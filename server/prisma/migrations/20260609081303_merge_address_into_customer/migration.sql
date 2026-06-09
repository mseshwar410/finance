/*
  Warnings:

  - You are about to drop the column `line` on the `Customer` table. All the data in the column will be lost.
  - You are about to alter the column `aadhaar` on the `Customer` table. The data in that column could be lost. The data in that column will be cast from `VarChar(191)` to `VarChar(20)`.
  - You are about to alter the column `area` on the `Customer` table. The data in that column could be lost. The data in that column will be cast from `VarChar(191)` to `VarChar(100)`.
  - You are about to alter the column `pincode` on the `Customer` table. The data in that column could be lost. The data in that column will be cast from `VarChar(191)` to `VarChar(20)`.
  - You are about to drop the `addresses` table. If the table is not empty, all the data it contains will be lost.
  - Added the required column `middleName` to the `Customer` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE `addresses` DROP FOREIGN KEY `addresses_clientId_fkey`;

-- AlterTable
ALTER TABLE `Client` ADD COLUMN `deletedAt` DATETIME(3) NULL;

-- AlterTable
ALTER TABLE `Customer` DROP COLUMN `line`,
    ADD COLUMN `addressProof1` VARCHAR(100) NULL,
    ADD COLUMN `addressProof2` VARCHAR(100) NULL,
    ADD COLUMN `createdBy` INTEGER NULL,
    ADD COLUMN `custId` VARCHAR(50) NULL,
    ADD COLUMN `deletedAt` DATETIME(3) NULL,
    ADD COLUMN `dob` DATETIME(3) NULL,
    ADD COLUMN `fatherTitle` VARCHAR(10) NULL,
    ADD COLUMN `idProof1` VARCHAR(100) NULL,
    ADD COLUMN `idProof2` VARCHAR(100) NULL,
    ADD COLUMN `intByCustomer` VARCHAR(100) NULL,
    ADD COLUMN `intByEmployee` VARCHAR(100) NULL,
    ADD COLUMN `middleName` VARCHAR(100) NOT NULL,
    ADD COLUMN `mobileNumber` VARCHAR(20) NULL,
    ADD COLUMN `shopName` VARCHAR(100) NULL,
    ADD COLUMN `shopType` VARCHAR(100) NULL,
    ADD COLUMN `surname` VARCHAR(100) NULL,
    ADD COLUMN `title` VARCHAR(10) NULL,
    ADD COLUMN `updatedBy` INTEGER NULL,
    MODIFY `aadhaar` VARCHAR(20) NULL,
    MODIFY `area` VARCHAR(100) NULL,
    MODIFY `address` TEXT NULL,
    MODIFY `pincode` VARCHAR(20) NULL;

-- AlterTable
ALTER TABLE `collections` ADD COLUMN `balanceAmount` DOUBLE NULL,
    ADD COLUMN `createdBy` INTEGER NULL,
    ADD COLUMN `deletedAt` DATETIME(3) NULL,
    ADD COLUMN `paymentMode` ENUM('CASH', 'UPI', 'BANK') NOT NULL DEFAULT 'CASH',
    ADD COLUMN `updatedBy` INTEGER NULL;

-- AlterTable
ALTER TABLE `lines` ADD COLUMN `createdBy` INTEGER NULL,
    ADD COLUMN `updatedBy` INTEGER NULL,
    ADD COLUMN `weeklyDay` VARCHAR(50) NULL;

-- AlterTable
ALTER TABLE `loan_accounts` ADD COLUMN `closedDate` DATETIME(3) NULL,
    ADD COLUMN `collection_order` INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN `createdBy` INTEGER NULL,
    ADD COLUMN `deletedAt` DATETIME(3) NULL,
    ADD COLUMN `loanType` VARCHAR(50) NULL,
    ADD COLUMN `updatedBy` INTEGER NULL,
    ADD COLUMN `weeklyDay` VARCHAR(50) NULL;

-- DropTable
DROP TABLE `addresses`;

-- CreateTable
CREATE TABLE `guarantors` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `customerId` INTEGER NOT NULL,
    `name` VARCHAR(150) NOT NULL,
    `mobileNumber` VARCHAR(20) NOT NULL,
    `address` TEXT NOT NULL,
    `relationship` VARCHAR(100) NOT NULL,
    `remarks` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `loan_renewal_history` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `previousAccountId` INTEGER NOT NULL,
    `newAccountId` INTEGER NOT NULL,
    `renewalDate` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `remarks` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE INDEX `Customer_customerCode_idx` ON `Customer`(`customerCode`);

-- CreateIndex
CREATE INDEX `Customer_phone_idx` ON `Customer`(`phone`);

-- CreateIndex
CREATE INDEX `collections_collectionDate_idx` ON `collections`(`collectionDate`);

-- CreateIndex
CREATE INDEX `loan_accounts_accountNo_idx` ON `loan_accounts`(`accountNo`);

-- AddForeignKey
ALTER TABLE `Customer` ADD CONSTRAINT `Customer_createdBy_fkey` FOREIGN KEY (`createdBy`) REFERENCES `SuperAdmin`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Customer` ADD CONSTRAINT `Customer_updatedBy_fkey` FOREIGN KEY (`updatedBy`) REFERENCES `SuperAdmin`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `lines` ADD CONSTRAINT `lines_createdBy_fkey` FOREIGN KEY (`createdBy`) REFERENCES `SuperAdmin`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `lines` ADD CONSTRAINT `lines_updatedBy_fkey` FOREIGN KEY (`updatedBy`) REFERENCES `SuperAdmin`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `loan_accounts` ADD CONSTRAINT `loan_accounts_clientId_fkey` FOREIGN KEY (`clientId`) REFERENCES `Client`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `loan_accounts` ADD CONSTRAINT `loan_accounts_createdBy_fkey` FOREIGN KEY (`createdBy`) REFERENCES `SuperAdmin`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `loan_accounts` ADD CONSTRAINT `loan_accounts_updatedBy_fkey` FOREIGN KEY (`updatedBy`) REFERENCES `SuperAdmin`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `collections` ADD CONSTRAINT `collections_createdBy_fkey` FOREIGN KEY (`createdBy`) REFERENCES `SuperAdmin`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `collections` ADD CONSTRAINT `collections_updatedBy_fkey` FOREIGN KEY (`updatedBy`) REFERENCES `SuperAdmin`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `guarantors` ADD CONSTRAINT `guarantors_customerId_fkey` FOREIGN KEY (`customerId`) REFERENCES `Customer`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `loan_renewal_history` ADD CONSTRAINT `loan_renewal_history_previousAccountId_fkey` FOREIGN KEY (`previousAccountId`) REFERENCES `loan_accounts`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `loan_renewal_history` ADD CONSTRAINT `loan_renewal_history_newAccountId_fkey` FOREIGN KEY (`newAccountId`) REFERENCES `loan_accounts`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- RenameIndex
ALTER TABLE `loan_accounts` RENAME INDEX `loan_accounts_customerCode_fkey` TO `loan_accounts_customerCode_idx`;
