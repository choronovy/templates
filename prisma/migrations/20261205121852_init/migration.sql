-- CreateTable
CREATE TABLE `users` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(100) NOT NULL,
    `email` VARCHAR(180) NOT NULL,
    `passwordHash` VARCHAR(255) NOT NULL,
    `role` ENUM('ADMIN', 'USER') NOT NULL DEFAULT 'USER',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `users_email_key`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `user_sessions` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `tokenHash` VARCHAR(128) NOT NULL,
    `userAgent` VARCHAR(255) NULL,
    `expiresAt` DATETIME(3) NOT NULL,
    `revokedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `user_sessions_tokenHash_key`(`tokenHash`),
    INDEX `user_sessions_userId_expiresAt_idx`(`userId`, `expiresAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `instagram_accounts` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `instagramUserId` VARCHAR(64) NOT NULL,
    `username` VARCHAR(100) NOT NULL,
    `accountType` ENUM('BUSINESS', 'CREATOR') NOT NULL DEFAULT 'BUSINESS',
    `accessTokenEncrypted` TEXT NOT NULL,
    `tokenType` VARCHAR(40) NULL,
    `scopes` TEXT NULL,
    `tokenExpiresAt` DATETIME(3) NULL,
    `connectionStatus` ENUM('CONNECTED', 'EXPIRED', 'REVOKED', 'DISCONNECTED', 'ERROR') NOT NULL DEFAULT 'CONNECTED',
    `lastError` TEXT NULL,
    `lastSyncedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `instagram_accounts_instagramUserId_key`(`instagramUserId`),
    INDEX `instagram_accounts_userId_connectionStatus_idx`(`userId`, `connectionStatus`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `bot_settings` (
    `id` VARCHAR(191) NOT NULL,
    `instagramAccountId` VARCHAR(191) NOT NULL,
    `isBotEnabled` BOOLEAN NOT NULL DEFAULT true,
    `isAutoReplyEnabled` BOOLEAN NOT NULL DEFAULT true,
    `defaultReply` TEXT NULL,
    `fallbackReply` TEXT NULL,
    `businessHoursEnabled` BOOLEAN NOT NULL DEFAULT false,
    `businessHoursJson` JSON NULL,
    `timezone` VARCHAR(64) NOT NULL DEFAULT 'Asia/Jakarta',
    `minDelaySeconds` INTEGER NOT NULL DEFAULT 5,
    `maxRepliesPerHour` INTEGER NOT NULL DEFAULT 60,
    `retentionDays` INTEGER NOT NULL DEFAULT 30,
    `logRetentionDays` INTEGER NOT NULL DEFAULT 14,
    `handoverPauseMinutes` INTEGER NOT NULL DEFAULT 1440,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `bot_settings_instagramAccountId_key`(`instagramAccountId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `auto_reply_rules` (
    `id` VARCHAR(191) NOT NULL,
    `instagramAccountId` VARCHAR(191) NOT NULL,
    `name` VARCHAR(120) NOT NULL,
    `description` TEXT NULL,
    `channel` ENUM('DM', 'ALL') NOT NULL DEFAULT 'DM',
    `matchType` ENUM('EXACT', 'CONTAINS', 'STARTS_WITH') NOT NULL DEFAULT 'CONTAINS',
    `keywords` JSON NOT NULL,
    `replyText` TEXT NOT NULL,
    `replyMediaType` ENUM('NONE', 'IMAGE', 'VIDEO') NOT NULL DEFAULT 'NONE',
    `replyMediaUrl` TEXT NULL,
    `priority` INTEGER NOT NULL DEFAULT 10,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `stopAutomation` BOOLEAN NOT NULL DEFAULT false,
    `hitCount` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `auto_reply_rules_instagramAccountId_isActive_priority_idx`(`instagramAccountId`, `isActive`, `priority`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `auto_reply_conditions` (
    `id` VARCHAR(191) NOT NULL,
    `ruleId` VARCHAR(191) NOT NULL,
    `conditionType` ENUM('MESSAGE_CONTAINS', 'MESSAGE_EXACT', 'MESSAGE_STARTS_WITH', 'MESSAGE_TYPE', 'BUSINESS_HOURS', 'ACCOUNT_STATUS', 'AUTOMATION_ENABLED', 'HANDOVER_STATUS') NOT NULL,
    `operator` ENUM('EQUALS', 'NOT_EQUALS', 'CONTAINS', 'STARTS_WITH', 'IN') NOT NULL DEFAULT 'EQUALS',
    `conditionValue` TEXT NOT NULL,
    `logicalGroup` ENUM('AND', 'OR') NOT NULL DEFAULT 'AND',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `auto_reply_conditions_ruleId_idx`(`ruleId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `quick_replies` (
    `id` VARCHAR(191) NOT NULL,
    `instagramAccountId` VARCHAR(191) NOT NULL,
    `title` VARCHAR(100) NOT NULL,
    `message` TEXT NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `quick_replies_instagramAccountId_idx`(`instagramAccountId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `conversations` (
    `id` VARCHAR(191) NOT NULL,
    `instagramAccountId` VARCHAR(191) NOT NULL,
    `participantId` VARCHAR(64) NOT NULL,
    `participantUsername` VARCHAR(100) NULL,
    `conversationReference` VARCHAR(191) NULL,
    `lastMessageAt` DATETIME(3) NULL,
    `lastUserMessageAt` DATETIME(3) NULL,
    `lastMessagePreview` VARCHAR(500) NULL,
    `unreadCount` INTEGER NOT NULL DEFAULT 0,
    `handoverStatus` ENUM('BOT', 'HUMAN') NOT NULL DEFAULT 'BOT',
    `handoverAt` DATETIME(3) NULL,
    `expiresAt` DATETIME(3) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `conversations_instagramAccountId_lastMessageAt_idx`(`instagramAccountId`, `lastMessageAt`),
    INDEX `conversations_expiresAt_idx`(`expiresAt`),
    UNIQUE INDEX `conversations_instagramAccountId_participantId_key`(`instagramAccountId`, `participantId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `messages` (
    `id` VARCHAR(191) NOT NULL,
    `conversationId` VARCHAR(191) NOT NULL,
    `instagramMessageId` VARCHAR(191) NULL,
    `idempotencyKey` VARCHAR(191) NULL,
    `senderId` VARCHAR(64) NOT NULL,
    `direction` ENUM('INCOMING', 'OUTGOING') NOT NULL,
    `messageType` ENUM('TEXT', 'IMAGE', 'VIDEO', 'REFERENCE', 'UNSUPPORTED') NOT NULL DEFAULT 'TEXT',
    `messageText` TEXT NULL,
    `mediaReference` TEXT NULL,
    `mediaExpiresAt` DATETIME(3) NULL,
    `deliveryStatus` ENUM('RECEIVED', 'PENDING', 'SENT', 'DELIVERED', 'READ', 'FAILED') NOT NULL DEFAULT 'RECEIVED',
    `errorMessage` TEXT NULL,
    `retryCount` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `deleteAfter` DATETIME(3) NOT NULL,

    UNIQUE INDEX `messages_instagramMessageId_key`(`instagramMessageId`),
    UNIQUE INDEX `messages_idempotencyKey_key`(`idempotencyKey`),
    INDEX `messages_conversationId_createdAt_idx`(`conversationId`, `createdAt`),
    INDEX `messages_deleteAfter_idx`(`deleteAfter`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `webhook_events` (
    `id` VARCHAR(191) NOT NULL,
    `instagramAccountId` VARCHAR(191) NULL,
    `eventKey` VARCHAR(191) NOT NULL,
    `eventType` VARCHAR(64) NOT NULL,
    `processingStatus` ENUM('RECEIVED', 'PROCESSED', 'IGNORED', 'FAILED') NOT NULL DEFAULT 'RECEIVED',
    `errorMessage` TEXT NULL,
    `payloadSummary` JSON NULL,
    `processedAt` DATETIME(3) NULL,
    `expiresAt` DATETIME(3) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `webhook_events_eventKey_key`(`eventKey`),
    INDEX `webhook_events_instagramAccountId_createdAt_idx`(`instagramAccountId`, `createdAt`),
    INDEX `webhook_events_expiresAt_idx`(`expiresAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `bot_activity_logs` (
    `id` VARCHAR(191) NOT NULL,
    `instagramAccountId` VARCHAR(191) NULL,
    `activityType` VARCHAR(64) NOT NULL,
    `description` TEXT NOT NULL,
    `metadata` JSON NULL,
    `expiresAt` DATETIME(3) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `bot_activity_logs_instagramAccountId_createdAt_idx`(`instagramAccountId`, `createdAt`),
    INDEX `bot_activity_logs_expiresAt_idx`(`expiresAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `user_sessions` ADD CONSTRAINT `user_sessions_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `instagram_accounts` ADD CONSTRAINT `instagram_accounts_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `bot_settings` ADD CONSTRAINT `bot_settings_instagramAccountId_fkey` FOREIGN KEY (`instagramAccountId`) REFERENCES `instagram_accounts`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `auto_reply_rules` ADD CONSTRAINT `auto_reply_rules_instagramAccountId_fkey` FOREIGN KEY (`instagramAccountId`) REFERENCES `instagram_accounts`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `auto_reply_conditions` ADD CONSTRAINT `auto_reply_conditions_ruleId_fkey` FOREIGN KEY (`ruleId`) REFERENCES `auto_reply_rules`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `quick_replies` ADD CONSTRAINT `quick_replies_instagramAccountId_fkey` FOREIGN KEY (`instagramAccountId`) REFERENCES `instagram_accounts`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `conversations` ADD CONSTRAINT `conversations_instagramAccountId_fkey` FOREIGN KEY (`instagramAccountId`) REFERENCES `instagram_accounts`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `messages` ADD CONSTRAINT `messages_conversationId_fkey` FOREIGN KEY (`conversationId`) REFERENCES `conversations`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `webhook_events` ADD CONSTRAINT `webhook_events_instagramAccountId_fkey` FOREIGN KEY (`instagramAccountId`) REFERENCES `instagram_accounts`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `bot_activity_logs` ADD CONSTRAINT `bot_activity_logs_instagramAccountId_fkey` FOREIGN KEY (`instagramAccountId`) REFERENCES `instagram_accounts`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
