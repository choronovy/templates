-- AlterTable
ALTER TABLE `instagram_accounts`
    ADD COLUMN `provider` ENUM('META_DIRECT', 'ZERNIO') NOT NULL DEFAULT 'META_DIRECT',
    ADD COLUMN `externalAccountId` VARCHAR(128) NULL,
    ADD COLUMN `externalProfileId` VARCHAR(128) NULL;

-- CreateIndex
CREATE UNIQUE INDEX `instagram_accounts_externalAccountId_key` ON `instagram_accounts`(`externalAccountId`);
