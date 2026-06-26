/*
  Warnings:

  - You are about to drop the column `collectionOrderNo` on the `loan_accounts` table. All the data in the column will be lost.
  - You are about to alter the column `accountNo` on the `loan_accounts` table. The data in that column could be lost. The data in that column will be cast from `VarChar(191)` to `Int`.
  - You are about to drop the `Client` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `SuperAdmin` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE `Client` DROP FOREIGN KEY `Client_roleId_fkey`;

-- DropForeignKey
ALTER TABLE `Client` DROP FOREIGN KEY `Client_superAdminId_fkey`;

-- DropForeignKey
ALTER TABLE `Customer` DROP FOREIGN KEY `Customer_clientId_fkey`;

-- DropForeignKey
ALTER TABLE `Customer` DROP FOREIGN KEY `Customer_createdBy_fkey`;

-- DropForeignKey
ALTER TABLE `Customer` DROP FOREIGN KEY `Customer_updatedBy_fkey`;

-- DropForeignKey
ALTER TABLE `Subscription` DROP FOREIGN KEY `Subscription_clientId_fkey`;

-- DropForeignKey
ALTER TABLE `SuperAdmin` DROP FOREIGN KEY `SuperAdmin_roleId_fkey`;

-- DropForeignKey
ALTER TABLE `cash_in_hand` DROP FOREIGN KEY `cash_in_hand_clientId_fkey`;

-- DropForeignKey
ALTER TABLE `cash_in_hand` DROP FOREIGN KEY `cash_in_hand_createdBy_fkey`;

-- DropForeignKey
ALTER TABLE `cash_in_hand` DROP FOREIGN KEY `cash_in_hand_updatedBy_fkey`;

-- DropForeignKey
ALTER TABLE `collections` DROP FOREIGN KEY `collections_clientId_fkey`;

-- DropForeignKey
ALTER TABLE `collections` DROP FOREIGN KEY `collections_createdBy_fkey`;

-- DropForeignKey
ALTER TABLE `collections` DROP FOREIGN KEY `collections_updatedBy_fkey`;

-- DropForeignKey
ALTER TABLE `expense_masters` DROP FOREIGN KEY `expense_masters_clientId_fkey`;

-- DropForeignKey
ALTER TABLE `lines` DROP FOREIGN KEY `lines_clientId_fkey`;

-- DropForeignKey
ALTER TABLE `lines` DROP FOREIGN KEY `lines_createdBy_fkey`;

-- DropForeignKey
ALTER TABLE `lines` DROP FOREIGN KEY `lines_updatedBy_fkey`;

-- DropForeignKey
ALTER TABLE `loan_accounts` DROP FOREIGN KEY `loan_accounts_clientId_fkey`;

-- DropForeignKey
ALTER TABLE `loan_accounts` DROP FOREIGN KEY `loan_accounts_createdBy_fkey`;

-- DropForeignKey
ALTER TABLE `loan_accounts` DROP FOREIGN KEY `loan_accounts_updatedBy_fkey`;

-- DropIndex
DROP INDEX `Customer_clientId_fkey` ON `Customer`;

-- DropIndex
DROP INDEX `Customer_createdBy_fkey` ON `Customer`;

-- DropIndex
DROP INDEX `Customer_updatedBy_fkey` ON `Customer`;

-- DropIndex
DROP INDEX `cash_in_hand_createdBy_fkey` ON `cash_in_hand`;

-- DropIndex
DROP INDEX `cash_in_hand_updatedBy_fkey` ON `cash_in_hand`;

-- DropIndex
DROP INDEX `collections_createdBy_fkey` ON `collections`;

-- DropIndex
DROP INDEX `collections_updatedBy_fkey` ON `collections`;

-- DropIndex
DROP INDEX `expense_masters_clientId_fkey` ON `expense_masters`;

-- DropIndex
DROP INDEX `lines_createdBy_fkey` ON `lines`;

-- DropIndex
DROP INDEX `lines_updatedBy_fkey` ON `lines`;

-- DropIndex
DROP INDEX `loan_accounts_createdBy_fkey` ON `loan_accounts`;

-- DropIndex
DROP INDEX `loan_accounts_updatedBy_fkey` ON `loan_accounts`;

-- AlterTable
ALTER TABLE `loan_accounts` DROP COLUMN `collectionOrderNo`,
    ADD COLUMN `balanceAmount` DOUBLE NOT NULL DEFAULT 0,
    ADD COLUMN `discount` DOUBLE NULL,
    ADD COLUMN `noOfDays` INTEGER NULL,
    ADD COLUMN `overDueDays` INTEGER NOT NULL DEFAULT 100,
    ADD COLUMN `paidAmount` DOUBLE NOT NULL DEFAULT 0,
    ADD COLUMN `penalty` DOUBLE NULL,
    MODIFY `accountNo` INTEGER NOT NULL;

-- DropTable
DROP TABLE `Client`;

-- DropTable
DROP TABLE `SuperAdmin`;

-- CreateTable
CREATE TABLE `organztion_users` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `mobilenumber` VARCHAR(191) NULL,
    `password` VARCHAR(191) NOT NULL,
    `status` ENUM('ACTIVE', 'INACTIVE') NOT NULL DEFAULT 'ACTIVE',
    `roleid` VARCHAR(191) NULL,
    `orgazation_id` INTEGER NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `organztion_users_email_key`(`email`),
    UNIQUE INDEX `organztion_users_mobilenumber_key`(`mobilenumber`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `organztion` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `super_admin_id` INTEGER NOT NULL,
    `roleId` VARCHAR(191) NULL,
    `name` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `phone` VARCHAR(191) NULL,
    `uniqueCode` VARCHAR(191) NOT NULL,
    `status` ENUM('ACTIVE', 'INACTIVE') NOT NULL DEFAULT 'ACTIVE',
    `deletedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `organztion_email_key`(`email`),
    UNIQUE INDEX `organztion_uniqueCode_key`(`uniqueCode`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `vouchers` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `clientId` INTEGER NOT NULL,
    `voucherType` ENUM('RECEIPT', 'PAYMENT') NOT NULL,
    `category` ENUM('LINE_VOUCHER', 'EMPLOYEE_VOUCHER', 'EXPENSE_VOUCHER', 'LINE_MINUS_VOUCHER', 'LINE_RETURN_VOUCHER', 'LINE_INVESTMENT_VOUCHER', 'LINE_PLUS_VOUCHER') NOT NULL,
    `voucherDate` DATETIME(3) NOT NULL,
    `amount` DECIMAL(12, 2) NOT NULL,
    `remarks` TEXT NULL,
    `lineNumber` INTEGER NULL,
    `expenseId` INTEGER NULL,
    `employeeId` INTEGER NULL,
    `customerCode` VARCHAR(191) NULL,
    `createdBy` INTEGER NULL,
    `updatedBy` INTEGER NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `organztion_users` ADD CONSTRAINT `organztion_users_roleid_fkey` FOREIGN KEY (`roleid`) REFERENCES `roles`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `organztion_users` ADD CONSTRAINT `organztion_users_orgazation_id_fkey` FOREIGN KEY (`orgazation_id`) REFERENCES `organztion`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `organztion` ADD CONSTRAINT `organztion_super_admin_id_fkey` FOREIGN KEY (`super_admin_id`) REFERENCES `organztion_users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `organztion` ADD CONSTRAINT `organztion_roleId_fkey` FOREIGN KEY (`roleId`) REFERENCES `roles`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Customer` ADD CONSTRAINT `Customer_clientId_fkey` FOREIGN KEY (`clientId`) REFERENCES `organztion`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Customer` ADD CONSTRAINT `Customer_createdBy_fkey` FOREIGN KEY (`createdBy`) REFERENCES `organztion_users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Customer` ADD CONSTRAINT `Customer_updatedBy_fkey` FOREIGN KEY (`updatedBy`) REFERENCES `organztion_users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Subscription` ADD CONSTRAINT `Subscription_clientId_fkey` FOREIGN KEY (`clientId`) REFERENCES `organztion`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `lines` ADD CONSTRAINT `lines_clientId_fkey` FOREIGN KEY (`clientId`) REFERENCES `organztion`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `lines` ADD CONSTRAINT `lines_createdBy_fkey` FOREIGN KEY (`createdBy`) REFERENCES `organztion_users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `lines` ADD CONSTRAINT `lines_updatedBy_fkey` FOREIGN KEY (`updatedBy`) REFERENCES `organztion_users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `loan_accounts` ADD CONSTRAINT `loan_accounts_clientId_fkey` FOREIGN KEY (`clientId`) REFERENCES `organztion`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `loan_accounts` ADD CONSTRAINT `loan_accounts_createdBy_fkey` FOREIGN KEY (`createdBy`) REFERENCES `organztion_users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `loan_accounts` ADD CONSTRAINT `loan_accounts_updatedBy_fkey` FOREIGN KEY (`updatedBy`) REFERENCES `organztion_users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `collections` ADD CONSTRAINT `collections_clientId_fkey` FOREIGN KEY (`clientId`) REFERENCES `organztion`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `collections` ADD CONSTRAINT `collections_createdBy_fkey` FOREIGN KEY (`createdBy`) REFERENCES `organztion_users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `collections` ADD CONSTRAINT `collections_updatedBy_fkey` FOREIGN KEY (`updatedBy`) REFERENCES `organztion_users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `expense_masters` ADD CONSTRAINT `expense_masters_clientId_fkey` FOREIGN KEY (`clientId`) REFERENCES `organztion`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cash_in_hand` ADD CONSTRAINT `cash_in_hand_clientId_fkey` FOREIGN KEY (`clientId`) REFERENCES `organztion`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cash_in_hand` ADD CONSTRAINT `cash_in_hand_createdBy_fkey` FOREIGN KEY (`createdBy`) REFERENCES `organztion_users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cash_in_hand` ADD CONSTRAINT `cash_in_hand_updatedBy_fkey` FOREIGN KEY (`updatedBy`) REFERENCES `organztion_users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `vouchers` ADD CONSTRAINT `vouchers_clientId_fkey` FOREIGN KEY (`clientId`) REFERENCES `organztion`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `vouchers` ADD CONSTRAINT `vouchers_expenseId_fkey` FOREIGN KEY (`expenseId`) REFERENCES `expense_masters`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `vouchers` ADD CONSTRAINT `vouchers_employeeId_fkey` FOREIGN KEY (`employeeId`) REFERENCES `organztion_users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `vouchers` ADD CONSTRAINT `vouchers_customerCode_fkey` FOREIGN KEY (`customerCode`) REFERENCES `Customer`(`customerCode`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `vouchers` ADD CONSTRAINT `vouchers_createdBy_fkey` FOREIGN KEY (`createdBy`) REFERENCES `organztion_users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `vouchers` ADD CONSTRAINT `vouchers_updatedBy_fkey` FOREIGN KEY (`updatedBy`) REFERENCES `organztion_users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
