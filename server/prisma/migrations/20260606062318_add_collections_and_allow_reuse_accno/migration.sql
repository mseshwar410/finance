-- DropForeignKey
ALTER TABLE `loan_accounts` DROP FOREIGN KEY `loan_accounts_clientId_fkey`;

-- DropIndex
DROP INDEX `loan_accounts_accountNo_key` ON `loan_accounts`;

-- DropIndex
DROP INDEX `loan_accounts_clientId_customerCode_lineNumber_accountNo_key` ON `loan_accounts`;

-- CreateTable
CREATE TABLE `collections` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `clientId` INTEGER NOT NULL,
    `loanAccountId` INTEGER NOT NULL,
    `collectionDate` DATETIME(3) NOT NULL,
    `collectionAmount` DOUBLE NOT NULL,
    `collectedAmount` DOUBLE NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `collections_clientId_loanAccountId_collectionDate_key`(`clientId`, `loanAccountId`, `collectionDate`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE INDEX `loan_accounts_clientId_accountNo_idx` ON `loan_accounts`(`clientId`, `accountNo`);


-- AddForeignKey
ALTER TABLE `collections` ADD CONSTRAINT `collections_clientId_fkey` FOREIGN KEY (`clientId`) REFERENCES `Client`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `collections` ADD CONSTRAINT `collections_loanAccountId_fkey` FOREIGN KEY (`loanAccountId`) REFERENCES `loan_accounts`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
