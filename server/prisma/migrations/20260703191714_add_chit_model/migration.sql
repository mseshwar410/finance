-- CreateTable
CREATE TABLE `chits` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `orgazation_id` INTEGER NOT NULL,
    `lineNo` VARCHAR(191) NOT NULL,
    `chitNameCustId` VARCHAR(191) NOT NULL,
    `chitAmount` DOUBLE NOT NULL,
    `totalDue` INTEGER NOT NULL,
    `commissionAmount` DOUBLE NOT NULL,
    `chitOpenDate` DATETIME(3) NOT NULL,
    `isCompleted` BOOLEAN NOT NULL DEFAULT false,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `chits` ADD CONSTRAINT `chits_orgazation_id_fkey` FOREIGN KEY (`orgazation_id`) REFERENCES `organztion`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
