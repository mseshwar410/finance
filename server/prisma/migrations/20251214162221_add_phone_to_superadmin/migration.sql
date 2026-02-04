/*
  Warnings:

  - A unique constraint covering the columns `[phone]` on the table `SuperAdmin` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE `SuperAdmin` ADD COLUMN `phone` VARCHAR(191) NULL;

-- CreateIndex
CREATE UNIQUE INDEX `SuperAdmin_phone_key` ON `SuperAdmin`(`phone`);
