-- AlterTable
ALTER TABLE `cash_in_hand` ADD COLUMN `createdBy` INTEGER NULL,
    ADD COLUMN `updatedBy` INTEGER NULL;

-- AddForeignKey
ALTER TABLE `cash_in_hand` ADD CONSTRAINT `cash_in_hand_createdBy_fkey` FOREIGN KEY (`createdBy`) REFERENCES `SuperAdmin`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cash_in_hand` ADD CONSTRAINT `cash_in_hand_updatedBy_fkey` FOREIGN KEY (`updatedBy`) REFERENCES `SuperAdmin`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
