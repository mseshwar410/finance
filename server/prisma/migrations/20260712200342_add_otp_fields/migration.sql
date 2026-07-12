-- AlterTable
ALTER TABLE `organztion_users` ADD COLUMN `otp_hash` VARCHAR(191) NULL,
    ADD COLUMN `otp_expires_at` DATETIME(3) NULL,
    ADD COLUMN `otp_attempts` INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN `otp_requested_at` DATETIME(3) NULL;
