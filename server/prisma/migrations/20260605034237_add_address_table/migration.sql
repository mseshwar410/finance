/*
  Warnings:

  - You are about to drop the `users` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE `users` DROP FOREIGN KEY `fk_user_role`;

-- DropTable
DROP TABLE `users`;

-- CreateTable
CREATE TABLE `addresses` (
    `id` VARCHAR(50) NOT NULL,
    `title` VARCHAR(10) NULL,
    `middleName` VARCHAR(100) NOT NULL,
    `surname` VARCHAR(100) NULL,
    `fatherTitle` VARCHAR(10) NULL,
    `dob` VARCHAR(100) NULL,
    `aadhaar` VARCHAR(20) NULL,
    `address` TEXT NOT NULL,
    `area` VARCHAR(100) NOT NULL,
    `district` VARCHAR(100) NULL,
    `state` VARCHAR(100) NULL,
    `city` VARCHAR(100) NULL,
    `taluk` VARCHAR(100) NULL,
    `pincode` VARCHAR(20) NOT NULL,
    `mobileNumber` VARCHAR(20) NOT NULL,
    `phoneNumber` VARCHAR(20) NULL,
    `faxNumber` VARCHAR(20) NULL,
    `idProof1` VARCHAR(100) NULL,
    `idProof2` VARCHAR(100) NULL,
    `addressProof1` VARCHAR(100) NULL,
    `addressProof2` VARCHAR(100) NULL,
    `shopType` VARCHAR(100) NULL,
    `shopName` VARCHAR(100) NULL,
    `custId` VARCHAR(50) NULL,
    `creditLimit` DOUBLE NOT NULL,
    `intByCustomer` VARCHAR(100) NULL,
    `intByEmployee` VARCHAR(100) NULL,
    `status` VARCHAR(20) NOT NULL DEFAULT 'Active',
    `clientId` INTEGER NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `addresses` ADD CONSTRAINT `addresses_clientId_fkey` FOREIGN KEY (`clientId`) REFERENCES `Client`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
