/*
  Warnings:

  - A unique constraint covering the columns `[code]` on the table `roles` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `code` to the `roles` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE `Client` ADD COLUMN `roleId` VARCHAR(191) NULL;

-- AlterTable
ALTER TABLE `SuperAdmin` ADD COLUMN `roleId` VARCHAR(191) NULL;

-- AlterTable
ALTER TABLE `roles` ADD COLUMN `code` VARCHAR(50) NOT NULL,
    ADD COLUMN `is_system_role` BOOLEAN NOT NULL DEFAULT false;

-- CreateIndex
CREATE UNIQUE INDEX `uk_role_code` ON `roles`(`code`);

-- CreateIndex
CREATE INDEX `idx_role_code` ON `roles`(`code`);

-- AddForeignKey
ALTER TABLE `SuperAdmin` ADD CONSTRAINT `SuperAdmin_roleId_fkey` FOREIGN KEY (`roleId`) REFERENCES `roles`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Client` ADD CONSTRAINT `Client_roleId_fkey` FOREIGN KEY (`roleId`) REFERENCES `roles`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
