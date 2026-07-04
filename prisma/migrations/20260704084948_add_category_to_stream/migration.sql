/*
  Warnings:

  - You are about to drop the column `categoryId` on the `streams` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "streams" DROP COLUMN "categoryId",
ADD COLUMN     "category_id" TEXT;

-- AddForeignKey
ALTER TABLE "streams" ADD CONSTRAINT "streams_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;
