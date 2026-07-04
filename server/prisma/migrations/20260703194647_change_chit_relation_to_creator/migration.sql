/*
  Warnings:

  - You are about to drop the column `orgazation_id` on the `chits` table. All the data in the column will be lost.
  - Added the required column `clientId` to the `chits` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE `chits` DROP FOREIGN KEY `chits_orgazation_id_fkey`;

-- DropIndex
DROP INDEX `chits_orgazation_id_fkey` ON `chits`;

-- AlterTable
ALTER TABLE `chits` DROP COLUMN `orgazation_id`,
    ADD COLUMN `clientId` INTEGER NOT NULL;

-- AddForeignKey
ALTER TABLE `chits` ADD CONSTRAINT `chits_clientId_fkey` FOREIGN KEY (`clientId`) REFERENCES `organztion_users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
