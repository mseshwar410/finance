-- CreateTable
CREATE TABLE `loan_accounts` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `clientId` INTEGER NOT NULL,
    `customerCode` VARCHAR(191) NOT NULL,
    `accountType` VARCHAR(191) NOT NULL,
    `lineNumber` INTEGER NOT NULL,
    `openDate` DATETIME(3) NOT NULL,
    `accountNo` VARCHAR(191) NOT NULL,
    `loanAmount` DOUBLE NOT NULL,
    `interestAmount` DOUBLE NOT NULL,
    `processingAmount` DOUBLE NOT NULL,
    `noOfDue` INTEGER NOT NULL,
    `dueAmount` DOUBLE NOT NULL,
    `previousCustomerAcNo` VARCHAR(191) NULL,
    `collectionOrderNo` VARCHAR(191) NULL,
    `status` ENUM('ACTIVE', 'CLOSED', 'DEFAULTED', 'RENEWED') NOT NULL DEFAULT 'ACTIVE',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `loan_accounts_accountNo_key`(`accountNo`),
    UNIQUE INDEX `loan_accounts_clientId_customerCode_lineNumber_accountNo_key`(`clientId`, `customerCode`, `lineNumber`, `accountNo`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `loan_accounts` ADD CONSTRAINT `loan_accounts_clientId_fkey` FOREIGN KEY (`clientId`) REFERENCES `Client`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `loan_accounts` ADD CONSTRAINT `loan_accounts_customerCode_fkey` FOREIGN KEY (`customerCode`) REFERENCES `Customer`(`customerCode`) ON DELETE RESTRICT ON UPDATE CASCADE;
