/*
  Warnings:

  - You are about to drop the column `custId` on the `Customer` table. All the data in the column will be lost.
  - You are about to drop the column `deletedAt` on the `Customer` table. All the data in the column will be lost.
  - You are about to drop the column `intByCustomer` on the `Customer` table. All the data in the column will be lost.
  - You are about to drop the column `intByEmployee` on the `Customer` table. All the data in the column will be lost.
  - You are about to drop the column `middleName` on the `Customer` table. All the data in the column will be lost.
  - You are about to drop the `guarantors` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE `guarantors` DROP FOREIGN KEY `guarantors_customerId_fkey`;

-- AlterTable
ALTER TABLE `Customer` DROP COLUMN `custId`,
    DROP COLUMN `deletedAt`,
    DROP COLUMN `intByCustomer`,
    DROP COLUMN `intByEmployee`,
    DROP COLUMN `middleName`,
    ADD COLUMN `fatherName` VARCHAR(100) NULL,
    ADD COLUMN `guarantorCode` VARCHAR(50) NULL;

-- DropTable
DROP TABLE `guarantors`;

-- CreateTable
CREATE TABLE `expense_masters` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `clientId` INTEGER NOT NULL,
    `lineNumber` INTEGER NOT NULL,
    `expenseName` VARCHAR(150) NOT NULL,
    `status` ENUM('ACTIVE', 'INACTIVE') NOT NULL DEFAULT 'ACTIVE',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `expense_masters` ADD CONSTRAINT `expense_masters_clientId_fkey` FOREIGN KEY (`clientId`) REFERENCES `Client`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
