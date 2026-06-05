-- CreateTable
CREATE TABLE `lines` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `clientId` INTEGER NOT NULL,
    `lineNumber` INTEGER NOT NULL,
    `lineName` VARCHAR(150) NOT NULL,
    `lineOpenDate` DATETIME(3) NOT NULL,
    `lineType` VARCHAR(50) NOT NULL,
    `lineEntryType` VARCHAR(50) NOT NULL,
    `thittamType` VARCHAR(150) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `lines_clientId_lineNumber_key`(`clientId`, `lineNumber`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `lines` ADD CONSTRAINT `lines_clientId_fkey` FOREIGN KEY (`clientId`) REFERENCES `Client`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
