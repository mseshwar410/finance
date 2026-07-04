/*
  Warnings:

  - You are about to drop the column `clientId` on the `chits` table. All the data in the column will be lost.
  - Added the required column `createdOrgUserId` to the `chits` table without a default value. This is not possible if the table is not empty.
  - Added the required column `orgazation_id` to the `chits` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE `chits` DROP FOREIGN KEY `chits_clientId_fkey`;

-- DropIndex
DROP INDEX `chits_clientId_fkey` ON `chits`;

-- AlterTable
ALTER TABLE `chits` DROP COLUMN `clientId`,
    ADD COLUMN `createdOrgUserId` INTEGER NOT NULL,
    ADD COLUMN `orgazation_id` INTEGER NOT NULL;

-- AddForeignKey
ALTER TABLE `chits` ADD CONSTRAINT `chits_orgazation_id_fkey` FOREIGN KEY (`orgazation_id`) REFERENCES `organztion`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `chits` ADD CONSTRAINT `chits_createdOrgUserId_fkey` FOREIGN KEY (`createdOrgUserId`) REFERENCES `organztion_users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
