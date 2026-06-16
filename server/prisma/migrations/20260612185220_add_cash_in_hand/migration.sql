-- CreateTable
CREATE TABLE `cash_in_hand` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `clientId` INTEGER NOT NULL,
    `lineNumber` INTEGER NOT NULL,
    `date` DATETIME(3) NOT NULL,
    `c2000` INTEGER NOT NULL DEFAULT 0,
    `c500` INTEGER NOT NULL DEFAULT 0,
    `c200` INTEGER NOT NULL DEFAULT 0,
    `c100` INTEGER NOT NULL DEFAULT 0,
    `c50` INTEGER NOT NULL DEFAULT 0,
    `c20` INTEGER NOT NULL DEFAULT 0,
    `c10` INTEGER NOT NULL DEFAULT 0,
    `c1` INTEGER NOT NULL DEFAULT 0,
    `bankAmount` DOUBLE NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `cash_in_hand_clientId_lineNumber_date_key`(`clientId`, `lineNumber`, `date`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `cash_in_hand` ADD CONSTRAINT `cash_in_hand_clientId_fkey` FOREIGN KEY (`clientId`) REFERENCES `Client`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
