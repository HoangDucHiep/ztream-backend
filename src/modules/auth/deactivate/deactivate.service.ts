import { PrismaService } from '@/src/core/prisma/prisma.service';
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MailService } from '../../libs/mail/mail.service';
import { TokenType, type User } from '@/prisma/generated';
import { destroySession } from '@/src/shared/utils/session.util';
import { Request } from 'express';
import { generateToken } from '@/src/shared/utils/generate-token.util';
import { getSessionMetadata } from '@/src/shared/utils/session-metadata.util';
import { DeactivateAccountInput } from './inputs/deactivate-account.input';
import { verify } from 'argon2';
import { TelegramService } from '../../libs/telegram/telegram.service';

@Injectable()
export class DeactivateService {
  public constructor(
    private readonly prismaService: PrismaService,
    private readonly configService: ConfigService,
    private readonly mailService: MailService,
    private readonly telegramService: TelegramService,
  ) {}

  public async deactivate(
    req: Request,
    input: DeactivateAccountInput,
    user: User,
    userAgent: string,
  ) {
    const { email, password, token } = input;

    if (user.email !== email) {
      throw new BadRequestException('Email does not match');
    }

    const isValidPassword = await verify(user.password, password);
    if (!isValidPassword) {
      throw new BadRequestException('Invalid password');
    }

    if (!token) {
      await this.sendDeactivateToken(req, user, userAgent);
      return { message: 'Deactivate token sent to email' };
    }

    await this.validateDeactivateToken(req, token);

    return { user, message: 'Account deactivated successfully' };
  }

  private async validateDeactivateToken(req: Request, token: string) {
    const existingToken = await this.prismaService.token.findUnique({
      where: {
        token: token,
        type: TokenType.DEACTIVATE,
      },
    });

    if (!existingToken) {
      throw new NotFoundException('Token not found');
    }

    if (!existingToken.userId) {
      throw new BadRequestException('Token is not linked to any user');
    }

    const hasExpired = new Date(existingToken.expiresIn) < new Date();
    if (hasExpired) {
      throw new BadRequestException('Token expired');
    }

    await this.prismaService.user.update({
      where: {
        id: existingToken.userId,
      },
      data: {
        isDeactivated: true,
        deactivatedAt: new Date(),
      },
    });

    await this.prismaService.token.delete({
      where: {
        id: existingToken.id,
        type: TokenType.DEACTIVATE,
      },
    });

    return destroySession(req, this.configService);
  }

  public async sendDeactivateToken(
    req: Request,
    user: User,
    userAgent: string,
  ) {
    const deactivateToken = await generateToken(
      this.prismaService,
      user,
      TokenType.DEACTIVATE,
      false,
    );

    const metadata = getSessionMetadata(req, userAgent);

    await this.mailService.sendDeactivateToken(
      deactivateToken.user!.email,
      deactivateToken.token,
      metadata,
    );

    if (
      deactivateToken.user!.notificationSettings!.telegramNotifications &&
      deactivateToken.user!.telegramId
    ) {
      await this.telegramService.sendDeactivateToken(
        deactivateToken.user!.telegramId,
        deactivateToken.token,
        metadata,
      );

      await this.telegramService.sendAccountDeletion(
        deactivateToken.user!.telegramId,
      );
    }

    return true;
  }
}
