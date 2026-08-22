import { PrismaService } from '@/src/core/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { LivekitService } from '../libs/livekit/livekit.service';
import { NotificationService } from '../notification/notification.service';
import { TelegramService } from '../libs/telegram/telegram.service';
import Stripe from 'stripe';
import { TransactionStatus } from '@/prisma/generated';
import { StripeService } from '../libs/stripe/stripe.service';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class WebhookService {
  public constructor(
    private readonly prismaService: PrismaService,
    private readonly livekitService: LivekitService,
    private readonly notificationService: NotificationService,
    private readonly telegramService: TelegramService,
    private readonly stripeService: StripeService,
    private readonly configService: ConfigService,
  ) {}

  public async receiveWebhookLivekit(
    body: string,
    authorization: string,
  ): Promise<void> {
    const event = this.livekitService.receiver.receive(
      body,
      authorization,
      true,
    );

    if (event.event === 'ingress_started') {
      console.log('STREAM STARTED: ', event.ingressInfo?.url);
      const stream = await this.prismaService.stream.update({
        where: {
          ingressId: event.ingressInfo?.ingressId,
        },
        data: {
          isLive: true,
        },
        include: {
          user: true,
        },
      });

      const followers = await this.prismaService.follow.findMany({
        where: {
          followingId: stream.user?.id,
          follower: {
            isDeactivated: false,
          },
        },
        include: {
          follower: {
            include: {
              notificationSettings: true,
            },
          },
        },
      });

      for (const follow of followers) {
        const follower = follow.follower;
        if (follower.notificationSettings?.siteNotifications) {
          await this.notificationService.createStreamStart(
            follower.id,
            stream.user!,
          );
        }

        if (
          follower.notificationSettings?.telegramNotifications &&
          follower.telegramId
        ) {
          await this.telegramService.sendStreamStart(
            follower.telegramId,
            stream.user!,
          );
        }
      }
    }

    if (event.event === 'ingress_ended') {
      console.log('STREAM ENDED: ', event.ingressInfo?.url);
      const stream = await this.prismaService.stream.update({
        where: {
          ingressId: event.ingressInfo?.ingressId,
        },
        data: {
          isLive: false,
        },
      });

      await this.prismaService.chatMessage.deleteMany({
        where: {
          streamId: stream.id,
        },
      });
    }
  }

  public async receiveWebhookStripe(event: Stripe.Event) {
    const session = event.data.object as Stripe.Checkout.Session;

    if (event.type === 'checkout.session.completed') {
      const planId = session.metadata?.planId;
      const userId = session.metadata?.userId;
      const channelId = session.metadata?.channelId;

      if (!planId || !userId || !channelId) {
        return;
      }

      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 30);

      const subscription =
        await this.prismaService.sponsorshipSubscription.create({
          data: {
            expiresAt,
            planId,
            userId,
            channelId,
          },
          include: {
            plan: true,
            user: true,
            channel: {
              include: {
                notificationSettings: true,
              },
            },
          },
        });

      await this.prismaService.transaction.updateMany({
        where: {
          stripeSubscriptionId: session.id,
          status: TransactionStatus.PENDING,
        },
        data: {
          status: TransactionStatus.SUCCESS,
        },
      });

      const channel = subscription.channel;
      const channelSettings = channel?.notificationSettings;
      const plan = subscription.plan;
      const sponsor = subscription.user;

      if (channel && channelSettings?.siteNotifications && plan && sponsor) {
        await this.notificationService.createNewSponsorship(
          channel.id,
          plan,
          sponsor,
        );
      }

      if (
        channel &&
        channelSettings?.telegramNotifications &&
        channel.telegramId &&
        plan &&
        sponsor
      ) {
        await this.telegramService.sendNewSponsorship(
          channel.telegramId,
          plan,
          sponsor,
        );
      }
    }

    if (event.type === 'checkout.session.expired') {
      await this.prismaService.transaction.updateMany({
        where: {
          stripeSubscriptionId: session.id,
        },
        data: {
          status: TransactionStatus.EXPIRED,
        },
      });
    }

    if (event.type === 'checkout.session.async_payment_failed') {
      await this.prismaService.transaction.updateMany({
        where: {
          stripeSubscriptionId: session.id,
        },
        data: {
          status: TransactionStatus.FAILED,
        },
      });
    }
  }

  public constructStripeEvent(payload: any, signature: any): Stripe.Event {
    return this.stripeService.webhooks.constructEvent(
      payload,
      signature,
      this.configService.getOrThrow<string>('STRIPE_WEBHOOK_SECRET'),
    );
  }
}
