import { Module } from '@nestjs/common';
import { CronService } from './cron.service';
import { ScheduleModule } from '@nestjs/schedule';
import { NotificationModule } from '../notification/notification.module';
import { MailModule } from '../libs/mail/mail.module';
import { StorageModule } from '../libs/storage/storage.module';
import { TelegramModule } from '../libs/telegram/telegram.module';

@Module({
  imports: [
    ScheduleModule.forRoot(),
    NotificationModule,
    MailModule,
    StorageModule,
    TelegramModule,
  ],
  providers: [CronService],
})
export class CronModule {}
