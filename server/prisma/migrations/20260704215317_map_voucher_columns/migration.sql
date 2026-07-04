/*
  Warnings:

  - You are about to drop the column `clientId` on the `vouchers` table. All the data in the column will be lost.
  - You are about to drop the column `createdBy` on the `vouchers` table. All the data in the column will be lost.
  - Added the required column `orgazation_id` to the `vouchers` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE `vouchers` DROP FOREIGN KEY `vouchers_clientId_fkey`;

-- DropForeignKey
ALTER TABLE `vouchers` DROP FOREIGN KEY `vouchers_createdBy_fkey`;

-- DropIndex
DROP INDEX `vouchers_clientId_fkey` ON `vouchers`;

-- DropIndex
DROP INDEX `vouchers_createdBy_fkey` ON `vouchers`;

-- AlterTable
ALTER TABLE `vouchers` RENAME COLUMN `clientId` TO `orgazation_id`,
                       RENAME COLUMN `createdBy` TO `createdOrgUserId`;

-- CreateTable
CREATE TABLE `chits_entry` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `chit_id` INTEGER NOT NULL,
    `created_user_id` INTEGER NOT NULL,
    `due_no` INTEGER NOT NULL,
    `paid_date` DATETIME(3) NOT NULL,
    `due_amount` DOUBLE NOT NULL,
    `kaseer_amount` DOUBLE NOT NULL DEFAULT 0,
    `net_amount` DOUBLE NOT NULL DEFAULT 0,
    `ri_percent` DOUBLE NOT NULL DEFAULT 0,
    `picked` BOOLEAN NOT NULL DEFAULT false,
    `narration` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `chits_entry_chit_id_due_no_key`(`chit_id`, `due_no`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `vouchers` ADD CONSTRAINT `vouchers_orgazation_id_fkey` FOREIGN KEY (`orgazation_id`) REFERENCES `organztion`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `vouchers` ADD CONSTRAINT `vouchers_createdOrgUserId_fkey` FOREIGN KEY (`createdOrgUserId`) REFERENCES `organztion_users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `chits_entry` ADD CONSTRAINT `chits_entry_chit_id_fkey` FOREIGN KEY (`chit_id`) REFERENCES `chits`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `chits_entry` ADD CONSTRAINT `chits_entry_created_user_id_fkey` FOREIGN KEY (`created_user_id`) REFERENCES `organztion_users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
