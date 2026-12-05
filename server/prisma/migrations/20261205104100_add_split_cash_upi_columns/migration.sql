-- AlterTable
ALTER TABLE `collections` ADD COLUMN `cashAmount` DOUBLE NOT NULL DEFAULT 0,
    ADD COLUMN `upiAmount` DOUBLE NOT NULL DEFAULT 0,
    MODIFY `paymentMode` ENUM('CASH', 'UPI', 'BANK', 'SPLIT') NOT NULL DEFAULT 'CASH';

-- Backfill historical split amounts from paymentMode and collectedAmount
UPDATE `collections`
SET `cashAmount` = `collectedAmount`, `upiAmount` = 0
WHERE `paymentMode` = 'CASH' AND `cashAmount` = 0 AND `upiAmount` = 0 AND `collectedAmount` > 0;

UPDATE `collections`
SET `cashAmount` = 0, `upiAmount` = `collectedAmount`
WHERE `paymentMode` IN ('UPI', 'BANK') AND `cashAmount` = 0 AND `upiAmount` = 0 AND `collectedAmount` > 0;
