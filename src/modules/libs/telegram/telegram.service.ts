import { type SponsorshipPlan, TokenType, type User } from '@/prisma/generated';
import { PrismaService } from '@/src/core/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Action, Command, Ctx, Start, Update } from 'nestjs-telegraf';
import { Context, Telegraf } from 'telegraf';
import { MESSAGES } from './telegram.messages';
import { BUTTONS } from './telegram.buttons';
import type { SessionMetadata } from '@/src/shared/types/session-metadata.type';

@Update()
@Injectable()
export class TelegramService extends Telegraf {
  private readonly _token: string;

  public constructor(
    private readonly prismaService: PrismaService,
    private readonly configService: ConfigService,
  ) {
    super(configService.getOrThrow<string>('TELEGRAM_BOT_TOKEN'));
    this._token = configService.getOrThrow<string>('TELEGRAM_BOT_TOKEN');
  }

  @Start()
  public async onStart(@Ctx() ctx: Context) {
    const chatId = ctx.chat!.id.toString();
    if (!('text' in ctx.message!) || !ctx.message) {
      return ctx.reply(MESSAGES.invalidToken);
    }

    const token = ctx.message.text.split(' ')[1];

    if (!token) {
      const user = await this.findUserByChatId(chatId);

      if (user) {
        await this.onMe(ctx);
      } else {
        await ctx.replyWithHTML(MESSAGES.welcome);
      }
      //return ctx.reply(MESSAGES.invalidToken);
    }

    const authToken = await this.prismaService.token.findUnique({
      where: {
        token,
        type: TokenType.TELEGRAM_AUTH,
      },
    });

    if (!authToken) {
      await ctx.reply(MESSAGES.invalidToken);
      return;
    }

    const hasExpired = new Date(authToken.expiresIn) < new Date();

    if (hasExpired) {
      await ctx.reply(MESSAGES.invalidToken);
    }

    await this.connectTelegram(authToken.userId!, chatId);

    await this.prismaService.token.delete({
      where: {
        id: authToken.id,
      },
    });

    await ctx.replyWithHTML(MESSAGES.authSuccess, BUTTONS.authSuccess);
  }

  @Command('me')
  @Action('me')
  public async onMe(@Ctx() ctx: Context) {
    const chatId = ctx.chat!.id.toString();
    const user = await this.findUserByChatId(chatId);

    if (!user) {
      await ctx.reply('User not found');
      return;
    }

    const followersCount = await this.prismaService.follow.count({
      where: {
        followingId: user.id,
      },
    });

    await ctx.replyWithHTML(
      MESSAGES.profile(user, followersCount),
      BUTTONS.profile,
    );
  }

  @Command('follows')
  @Action('follows')
  public async onFollows(@Ctx() ctx: Context) {
    const chatId = ctx.chat!.id.toString();

    const user = await this.findUserByChatId(chatId);

    if (!user) {
      await ctx.reply('User not found');
      return;
    }

    const follows = await this.prismaService.follow.findMany({
      where: {
        followerId: user.id,
      },
      include: {
        following: true,
      },
    });

    if (user && follows.length) {
      const followsList = follows
        .map((follow) => MESSAGES.follows(follow.following))
        .join('\n');

      const message = `<b>🌟 Channels you are subscribed to:</b>\n\n${followsList}`;

      await ctx.replyWithHTML(message);
    } else {
      await ctx.replyWithHTML('<b>❌ You have no subscriptions.</b>');
    }
  }

  public async sendPasswordResetToken(
    chatId: string,
    token: string,
    metadata: SessionMetadata,
  ) {
    await this.telegram.sendMessage(
      chatId,
      MESSAGES.resetPassword(token, metadata),
      {
        parse_mode: 'HTML',
      },
    );
  }

  public async sendDeactivateToken(
    chatId: string,
    token: string,
    metadata: SessionMetadata,
  ) {
    await this.telegram.sendMessage(
      chatId,
      MESSAGES.deactivate(token, metadata),
      {
        parse_mode: 'HTML',
      },
    );
  }

  public async sendAccountDeletion(chatId: string) {
    await this.telegram.sendMessage(chatId, MESSAGES.accountDeleted, {
      parse_mode: 'HTML',
    });
  }

  public async sendStreamStart(chatId: string, channel: User) {
    await this.telegram.sendMessage(chatId, MESSAGES.streamStart(channel), {
      parse_mode: 'HTML',
    });
  }

  public async sendNewFollowing(chatId: string, follower: User) {
    console.log('[Telegram] sendNewFollowing called', {
      chatId,
      followerUsername: follower.username,
    });

    const user: { _count: { followers: number } } | null =
      await this.prismaService.user.findUnique({
        where: {
          telegramId: chatId,
        },
        select: {
          _count: {
            select: { followers: true },
          },
        },
      });

    if (!user) {
      console.log('[Telegram] User not found for chatId:', chatId);
      await this.telegram.sendMessage(chatId, 'User not found');
      return;
    }

    console.log(
      '[Telegram] Sending message to',
      chatId,
      'with followers count:',
      user._count.followers,
    );

    await this.telegram.sendMessage(
      chatId,
      MESSAGES.newFollowing(follower, user._count.followers),
      {
        parse_mode: 'HTML',
      },
    );
  }

  public async sendNewSponsorship(
    chatId: string,
    plan: SponsorshipPlan,
    sponsor: User,
  ) {
    await this.telegram.sendMessage(
      chatId,
      MESSAGES.newSponsorship(plan, sponsor),
      {
        parse_mode: 'HTML',
      },
    );
  }

  public async sendEnableTwoFactor(chatId: string) {
    await this.telegram.sendMessage(chatId, MESSAGES.enableTwoFactor, {
      parse_mode: 'HTML',
    });
  }

  public async sendVerifyChannel(chatId: string) {
    await this.telegram.sendMessage(chatId, MESSAGES.verifyChannel, {
      parse_mode: 'HTML',
    });
  }

  private async connectTelegram(userId: string, chatId: string) {
    await this.prismaService.user.update({
      where: {
        id: userId,
      },
      data: {
        telegramId: chatId,
      },
    });
  }

  private async findUserByChatId(chatId: string) {
    const user = await this.prismaService.user.findUnique({
      where: {
        telegramId: chatId,
      },
      include: {
        followers: true,
        followings: true,
      },
    });

    return user;
  }
}
