-- AlterTable
ALTER TABLE `Event` ADD COLUMN `cancelledAt` DATETIME(3) NULL,
    ADD COLUMN `joinUrl` VARCHAR(500) NULL;

-- AlterTable
ALTER TABLE `Submission` ADD COLUMN `email` VARCHAR(191) NULL,
    ADD COLUMN `phone` VARCHAR(30) NULL;

-- Giữ lại liên hệ cũ: email sang cột email, còn lại sang số điện thoại.
UPDATE `Submission` SET `email` = LOWER(LEFT(`contact`, 191)) WHERE `contact` LIKE '%@%';
UPDATE `Submission` SET `phone` = LEFT(`contact`, 30) WHERE `contact` NOT LIKE '%@%';

ALTER TABLE `Submission` DROP COLUMN `contact`;

-- CreateTable
CREATE TABLE `AdminUser` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `email` VARCHAR(191) NOT NULL,
    `name` VARCHAR(120) NOT NULL,
    `passwordHash` VARCHAR(255) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `AdminUser_email_key`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AdminSession` (
    `tokenHash` CHAR(64) NOT NULL,
    `userId` INTEGER NOT NULL,
    `expiresAt` DATETIME(3) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `AdminSession_expiresAt_idx`(`expiresAt`),
    PRIMARY KEY (`tokenHash`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `LoginFailure` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `key` CHAR(64) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `LoginFailure_key_createdAt_idx`(`key`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Member` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(200) NOT NULL,
    `company` VARCHAR(200) NULL,
    `email` VARCHAR(191) NULL,
    `phone` VARCHAR(30) NULL,
    `note` VARCHAR(600) NULL,
    `active` BOOLEAN NOT NULL DEFAULT true,
    `emailOptOut` BOOLEAN NOT NULL DEFAULT false,
    `unsubToken` VARCHAR(64) NOT NULL,
    `submissionId` INTEGER NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `Member_email_key`(`email`),
    UNIQUE INDEX `Member_unsubToken_key`(`unsubToken`),
    UNIQUE INDEX `Member_submissionId_key`(`submissionId`),
    INDEX `Member_active_name_idx`(`active`, `name`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Notification` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `kind` ENUM('ANNOUNCE', 'REMINDER', 'CUSTOM') NOT NULL,
    `audience` ENUM('MEMBERS', 'REGISTRANTS') NOT NULL,
    `status` ENUM('SCHEDULED', 'SENT', 'CANCELLED') NOT NULL DEFAULT 'SCHEDULED',
    `subject` VARCHAR(200) NOT NULL,
    `message` TEXT NOT NULL,
    `eventId` INTEGER NULL,
    `offsetMinutes` INTEGER NULL,
    `sendAt` DATETIME(3) NOT NULL,
    `sentAt` DATETIME(3) NULL,
    `recipientCount` INTEGER NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `Notification_status_sendAt_idx`(`status`, `sendAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Email` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `toAddress` VARCHAR(191) NOT NULL,
    `subject` VARCHAR(300) NOT NULL,
    `html` MEDIUMTEXT NOT NULL,
    `text` MEDIUMTEXT NOT NULL,
    `ics` TEXT NULL,
    `unsubscribeUrl` VARCHAR(500) NULL,
    `status` ENUM('PENDING', 'SENDING', 'SENT', 'FAILED') NOT NULL DEFAULT 'PENDING',
    `attempts` INTEGER NOT NULL DEFAULT 0,
    `nextAttemptAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `lockedAt` DATETIME(3) NULL,
    `expiresAt` DATETIME(3) NULL,
    `sentAt` DATETIME(3) NULL,
    `lastError` VARCHAR(500) NULL,
    `notificationId` INTEGER NULL,
    `dedupeKey` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `Email_dedupeKey_key`(`dedupeKey`),
    INDEX `Email_status_nextAttemptAt_idx`(`status`, `nextAttemptAt`),
    INDEX `Email_toAddress_createdAt_idx`(`toAddress`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `AdminSession` ADD CONSTRAINT `AdminSession_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `AdminUser`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Member` ADD CONSTRAINT `Member_submissionId_fkey` FOREIGN KEY (`submissionId`) REFERENCES `Submission`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Notification` ADD CONSTRAINT `Notification_eventId_fkey` FOREIGN KEY (`eventId`) REFERENCES `Event`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Email` ADD CONSTRAINT `Email_notificationId_fkey` FOREIGN KEY (`notificationId`) REFERENCES `Notification`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
