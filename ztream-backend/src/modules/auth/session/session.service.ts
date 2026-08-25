import { PrismaService } from '@/src/core/prisma/prisma.service';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { LoginInput } from './inputs/login.input';
import { verify } from 'argon2';
import type { Request } from 'express';
import { ConfigService } from '@nestjs/config';
import { RedisService } from '@/src/core/redis/redis.service';
import session from 'express-session';
import { destroySession, saveSession } from '@/src/shared/utils/session.util';
import { VerificationService } from '../verification/verification.service';
import { getSessionMetadata } from '@/src/shared/utils/session-metadata.util';
import { TOTP } from 'otpauth';

@Injectable()
export class SessionService {
  public constructor(
    private readonly prismaService: PrismaService,
    private readonly redisService: RedisService,
    private readonly configService: ConfigService,
    private readonly verificationService: VerificationService,
  ) {}

  public async findByUser(req: Request) {
    const userId = req.session.userId;

    if (!userId) {
      throw new UnauthorizedException('Not authenticated!');
    }

    const keys = await this.redisService.keys('*');

    const userSessions: (session.SessionData & { id: string })[] = [];

    console.log(keys);

    for (const key of keys) {
      const sessionData = await this.redisService.get(key);

      if (sessionData) {
        const session = JSON.parse(sessionData) as session.SessionData;

        if (session.userId === userId) {
          userSessions.push({
            ...session,
            id: key.split(':')[1],
          });
        }
      }
    }

    userSessions.sort(
      (a, b) =>
        new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime(),
    );

    console.log(userSessions);

    return userSessions.filter((session) => session.id !== req.session.id);
  }

  public async findCurrent(req: Request) {
    const sessionId = req.session.id;

    const sessionData = await this.redisService.get(
      `${this.configService.getOrThrow<string>('SESSION_FOLDER')}:${sessionId}`,
    );

    const session = JSON.parse(sessionData!) as session.SessionData;

    return {
      ...session,
      id: sessionId,
    };
  }

  public async login(req: Request, input: LoginInput, userAgent: string) {
    const { login, password, pin } = input;

    const user = await this.prismaService.user.findFirst({
      where: {
        OR: [{ username: { equals: login } }, { email: { equals: login } }],
      },
    });

    if (!user) {
      throw new NotFoundException('User not found!');
    }

    const isValidPassword = await verify(user.password, password);

    if (!isValidPassword) {
      throw new UnauthorizedException('Invalid credentials!');
    }

    if (!user.isEmailVerified) {
      await this.verificationService.sendVerificationToken(user);

      throw new BadRequestException(
        'Email not verified! A new verification token has been sent to your email.',
      );
    }

    if (user.isTotpEnabled) {
      if (!pin) {
        return {
          message: 'TOTP code required',
        };
      }

      const totp = new TOTP({
        issuer: 'Ztream',
        label: `${user.email}`,
        algorithm: 'SHA1',
        digits: 6,
        secret: user.totpSecret!,
      });

      const delta = totp.validate({ token: pin });

      if (delta === null) {
        throw new BadRequestException('Invalid TOTP code');
      }
    }

    const metadata = getSessionMetadata(req, userAgent);

    await saveSession(req, user, metadata);

    return {
      user,
      message: 'Login successful',
    };
  }

  public async logout(req: Request) {
    return destroySession(req, this.configService);
  }

  // eslint-disable-next-line @typescript-eslint/require-await
  public async clearSession(req: Request): Promise<boolean> {
    const sessionName = this.configService.getOrThrow<string>('SESSION_NAME');
    req.res?.clearCookie(sessionName);
    return true;
  }

  public async remove(req: Request, id: string) {
    if (req.session.id === id) {
      throw new ConflictException('Session ID conflict');
    }
    await this.redisService.del(
      `${this.configService.getOrThrow<string>('SESSION_FOLDER')}:${id}`,
    );

    return true;
  }
}
