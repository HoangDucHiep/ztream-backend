import { PrismaService } from '@/src/core/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { MailService } from '../../libs/mail/mail.service';
import { VerificationInput } from './inputs/verification.input';
import { TokenType, User } from '@/prisma/generated';
import { getSessionMetadata } from '@/src/shared/utils/session-metadata.util';
import { saveSession } from '@/src/shared/utils/session.util';
import { Request } from 'express';
import { generateToken } from '@/src/shared/utils/generate-token.util';
import { AuthModel } from '../account/models/auth.model';
import { UserModel } from '../account/models/user.model';

@Injectable()
export class VerificationService {
  public constructor(
    private readonly prismaService: PrismaService,
    private readonly mailService: MailService,
  ) {}

  public async verify(
    req: Request,
    input: VerificationInput,
    userAgent: string,
  ): Promise<AuthModel> {
    const { token } = input;

    const existingToken = await this.prismaService.token.findUnique({
      where: {
        token: token,
        type: TokenType.EMAIL_VERIFY,
      },
    });

    if (!existingToken) {
      return { user: undefined, message: 'Token not found' };
    }

    if (!existingToken.userId) {
      return { user: undefined, message: 'Token is not linked to any user' };
    }

    const hasExpired = new Date(existingToken.expiresIn) < new Date();
    if (hasExpired) {
      return { user: undefined, message: 'Token expired' };
    }

    const user = await this.prismaService.user.update({
      where: {
        id: existingToken.userId,
      },
      data: {
        isEmailVerified: true,
      },
    });

    await this.prismaService.token.delete({
      where: {
        id: existingToken.id,
        type: TokenType.EMAIL_VERIFY,
      },
    });

    const metadata = getSessionMetadata(req, userAgent);
    const sessionUser = await saveSession(req, user, metadata);

    return { user: sessionUser as UserModel, message: undefined };
  }

  public async sendVerificationToken(user: User) {
    const verificationToken = await generateToken(
      this.prismaService,
      user,
      TokenType.EMAIL_VERIFY,
      true,
    );

    await this.mailService.sendVerificationToken(
      user.email,
      verificationToken.token,
    );

    return true;
  }
}
