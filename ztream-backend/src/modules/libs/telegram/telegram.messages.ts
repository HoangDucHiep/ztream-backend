import type { SponsorshipPlan, User } from '@/prisma/generated';
import { SessionMetadata } from '@/src/shared/types/session-metadata.type';

export const MESSAGES = {
  welcome:
    `<b>👋 Welcome to ZStream Bot!</b>\n\n` +
    `To receive notifications and improve your experience with the platform, let's link your Telegram account with ZStream.\n\n` +
    `Click the button below and go to the <b>Notifications</b> section to complete the setup.`,
  authSuccess: `🎉 You have successfully authorized and your Telegram account is linked with ZStream!\n\n`,
  invalidToken: '❌ Invalid or expired token.',
  profile: (user: User, followersCount: number) =>
    `<b>👤 User profile:</b>\n` +
    `👤 Username: <b>${user.username}</b>\n` +
    `📧 Email: <b>${user.email}</b>\n` +
    `👥 Followers count: <b>${followersCount}</b>\n` +
    `📄 About: <b>${user.bio || 'Not specified'}</b>\n\n` +
    `🔧 Click the button below to go to profile settings.`,
  follows: (user: User) =>
    `<a href="https://zstream.com/${user.username}">${user.username}</a>`,
  resetPassword: (token: string, metadata: SessionMetadata) =>
    `<b>🔒 Password Reset</b>\n\n` +
    `You requested a password reset for your account on the <b>ZStream</b> platform.\n\n` +
    `To create a new password, please follow this link:\n\n` +
    `<a href="https://zstream.com/account/recovery/${token}">Reset Password</a>\n\n` +
    `📅 <b>Request Date:</b> ${new Date().toLocaleDateString()} at ${new Date().toLocaleTimeString()}\n\n` +
    `💻 <b>Request Information:</b>\n` +
    `🌍 <b>Location:</b> ${metadata.location.country}, ${metadata.location.city}\n` +
    `🖥 <b>Operating System:</b> ${metadata.device.os}\n` +
    `🌐 <b>Browser:</b> ${metadata.device.browser}\n` +
    `📡 <b>IP Address:</b> ${metadata.ip}\n\n` +
    `If you did not make this request, simply ignore this message.\n\n` +
    `Thank you for using <b>ZStream</b>! 🚀`,
  deactivate: (token: string, metadata: SessionMetadata) =>
    `<b>🔒 Account Deactivation</b>\n\n` +
    `You requested to deactivate your account on <b>Ztream</b>.\n\n` +
    `Confirmation code: <b>${token}</b>\n\n` +
    `📅 <b>Request Date:</b> ${new Date().toLocaleDateString()} at ${new Date().toLocaleTimeString()}\n\n` +
    `💻 <b>Request Information:</b>\n` +
    `🌍 <b>Location:</b> ${metadata.location.country}, ${metadata.location.city}\n` +
    `🖥 <b>Operating System:</b> ${metadata.device.os}\n` +
    `🌐 <b>Browser:</b> ${metadata.device.browser}\n` +
    `📡 <b>IP Address:</b> ${metadata.ip}\n\n` +
    `<b>What happens after deactivation:</b>\n\n` +
    `1. You will be automatically logged out and lose access to your account.\n` +
    `2. If you do not cancel deactivation within 7 days, your account will be <b>permanently deleted</b> along with all your information, data, and subscriptions.\n\n` +
    `<b>⚠️ Attention:</b> If you change your mind within 7 days, you can contact our support team to restore access before full deletion.\n\n` +
    `After deletion, recovery will be impossible and all data will be lost.\n\n` +
    `If you did not intend to deactivate, simply ignore this message. Your account will remain active.\n\n` +
    `Thank you for using <b>ZStream</b>! We are always happy to see you on our platform and hope you stay with us. 🚀\n\n` +
    `Best regards,\n` +
    `ZStream Team`,
  accountDeleted:
    `<b>⚠️ Your account has been completely deleted.</b>\n\n` +
    `Your account has been fully erased from the Ztream database. All your data and information have been permanently removed. ❌\n\n` +
    `📭 You will no longer receive notifications in Telegram or by email.\n\n` +
    `If you want to return to the platform, you can register again using the following link:\n` +
    `<b><a href="https://zstream.com/account/create">Register on ZStream</a></b>\n\n` +
    `Thank you for being with us! We will always be happy to see you on the platform. 🫖\n` +
    `Best regards,\n` +
    `ZStream Team`,
  streamStart: (channel: User) =>
    `<b>📡 A stream has started on channel ${channel.displayName}!</b>\n\n` +
    `Watch here: <a href="https://zstream.com/${channel.username}">Go to stream</a>`,

  newFollowing: (follower: User, followersCount: number) =>
    `<b>You have a new follower!</b>\n\nThis user <a href="https://zstream.com/${follower.username}">${follower.displayName}</a>\n\nTotal number of followers on your channel: ${followersCount}`,
  newSponsorship: (plan: SponsorshipPlan, sponsor: User) =>
    `<b>🎉 New Sponsorship!</b>\n\n` +
    `You have received a new sponsorship for plan <b>${plan.title}</b>.\n` +
    `💰 Amount: <b>${plan.price} USD</b>\n` +
    `🧑‍💻 Sponsor: <a href="https://zstream.com/${sponsor.username}">${sponsor.displayName}</a>\n` +
    `📅 Date: <b>${new Date().toLocaleDateString()} at ${new Date().toLocaleTimeString()}</b>\n\n` +
    `Thank you for your work and support on the ZStream platform!`,
  enableTwoFactor:
    `🔐 Ensure your security!\n\n` +
    `Enable two-factor authentication in <a href="https://zstream.com/dashboard/settings">account settings</a>.`,
  verifyChannel:
    `<b>🎉 Congratulations! Your channel is verified</b>\n\n` +
    `We are pleased to inform you that your channel is now verified, and you have received the official badge.\n\n` +
    `The verification badge confirms the authenticity of your channel and increases viewer trust.\n\n` +
    `Thank you for being with us and continuing to grow your channel together with ZStream!`,
};
