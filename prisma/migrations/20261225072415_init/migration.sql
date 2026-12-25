-- CreateTable
CREATE TABLE `ClubYear` (
    `year` INTEGER NOT NULL,
    `isDraft` BOOLEAN NOT NULL DEFAULT true,
    `targetSummary` VARCHAR(300) NOT NULL,
    `tradeTarget` INTEGER NOT NULL,

    PRIMARY KEY (`year`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Leader` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `year` INTEGER NOT NULL,
    `name` VARCHAR(120) NOT NULL,
    `role` VARCHAR(120) NOT NULL,
    `position` INTEGER NOT NULL,

    UNIQUE INDEX `Leader_year_position_key`(`year`, `position`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `MonthPlan` (
    `year` INTEGER NOT NULL,
    `month` INTEGER NOT NULL,
    `topic` VARCHAR(120) NOT NULL,
    `text` VARCHAR(300) NOT NULL,
    `members` INTEGER NULL,

    PRIMARY KEY (`year`, `month`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Target` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `year` INTEGER NOT NULL,
    `position` INTEGER NOT NULL,
    `label` VARCHAR(120) NOT NULL,
    `unit` VARCHAR(60) NOT NULL,
    `isPercent` BOOLEAN NOT NULL DEFAULT false,
    `q1` DOUBLE NOT NULL,
    `q2` DOUBLE NOT NULL,
    `q3` DOUBLE NOT NULL,
    `q4` DOUBLE NOT NULL,
    `total` DOUBLE NOT NULL,

    UNIQUE INDEX `Target_year_position_key`(`year`, `position`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Event` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `slug` VARCHAR(191) NOT NULL,
    `title` VARCHAR(200) NOT NULL,
    `type` ENUM('MEETING', 'TRAINING', 'WORKSHOP', 'MAJOR', 'VISIT', 'TRADE') NOT NULL,
    `startsAt` DATETIME(3) NOT NULL,
    `endsAt` DATETIME(3) NOT NULL,
    `place` VARCHAR(200) NOT NULL,
    `isOnline` BOOLEAN NOT NULL DEFAULT false,
    `description` TEXT NULL,
    `attendeeCount` INTEGER NULL,
    `guestCount` INTEGER NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `Event_slug_key`(`slug`),
    INDEX `Event_startsAt_idx`(`startsAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Post` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `slug` VARCHAR(191) NOT NULL,
    `title` VARCHAR(200) NOT NULL,
    `excerpt` VARCHAR(300) NOT NULL,
    `content` LONGTEXT NOT NULL,
    `youtubeUrl` VARCHAR(300) NULL,
    `publishedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `Post_slug_key`(`slug`),
    INDEX `Post_publishedAt_idx`(`publishedAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Submission` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `kind` ENUM('JOIN', 'NEED', 'TRADE', 'SIGNUP') NOT NULL,
    `status` ENUM('PENDING', 'APPROVED', 'REJECTED') NOT NULL DEFAULT 'PENDING',
    `name` VARCHAR(200) NOT NULL,
    `company` VARCHAR(200) NOT NULL,
    `contact` VARCHAR(200) NOT NULL,
    `note` VARCHAR(600) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `ipHash` CHAR(64) NOT NULL,
    `eventId` INTEGER NULL,
    `activeSignupKey` VARCHAR(230) NULL,
    `partner` VARCHAR(200) NULL,
    `dealRef` VARCHAR(100) NULL,
    `dealDate` DATE NULL,
    `dealValue` INTEGER NULL,
    `proof` VARCHAR(600) NULL,
    `approvedDealRef` VARCHAR(100) NULL,

    UNIQUE INDEX `Submission_activeSignupKey_key`(`activeSignupKey`),
    UNIQUE INDEX `Submission_approvedDealRef_key`(`approvedDealRef`),
    INDEX `Submission_kind_status_createdAt_idx`(`kind`, `status`, `createdAt`),
    INDEX `Submission_status_dealDate_idx`(`status`, `dealDate`),
    INDEX `Submission_ipHash_createdAt_idx`(`ipHash`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `Leader` ADD CONSTRAINT `Leader_year_fkey` FOREIGN KEY (`year`) REFERENCES `ClubYear`(`year`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `MonthPlan` ADD CONSTRAINT `MonthPlan_year_fkey` FOREIGN KEY (`year`) REFERENCES `ClubYear`(`year`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Target` ADD CONSTRAINT `Target_year_fkey` FOREIGN KEY (`year`) REFERENCES `ClubYear`(`year`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Submission` ADD CONSTRAINT `Submission_eventId_fkey` FOREIGN KEY (`eventId`) REFERENCES `Event`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
