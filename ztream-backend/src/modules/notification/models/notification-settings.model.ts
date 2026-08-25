import { Field, ObjectType } from '@nestjs/graphql';
import { UserModel } from '../../auth/account/models/user.model';
import type { NotificationSettings } from '@/prisma/generated';

@ObjectType()
export class NotificationSettingsModel implements NotificationSettings {
  @Field(() => String)
  public id: string;

  @Field(() => Boolean)
  emailNotifications: boolean;

  @Field(() => Boolean)
  siteNotifications: boolean;

  @Field(() => Boolean)
  telegramNotifications: boolean;

  @Field(() => String)
  userId: string;

  @Field(() => UserModel)
  user: UserModel;

  @Field(() => Date)
  createdAt: Date;

  @Field(() => Date)
  updatedAt: Date;
}

@ObjectType()
export class ChangeNotificationsSettingsResponse {
  @Field(() => NotificationSettingsModel)
  public notificationSettings: NotificationSettingsModel;

  @Field(() => String, { nullable: true })
  public telegramAuthToken?: string;
}
