/*
  Warnings:

  - Made the column `user_id` on table `notification_settings` required. This step will fail if there are existing NULL values in that column.

*/
-- AlterTable
ALTER TABLE "notification_settings" ALTER COLUMN "user_id" SET NOT NULL;
