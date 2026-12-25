-- AlterTable
ALTER TABLE `Post` ADD COLUMN `coverId` INTEGER NULL,
    ADD COLUMN `draft` JSON NULL,
    ADD COLUMN `editedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    ADD COLUMN `hasVideo` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `seoDescription` VARCHAR(300) NULL,
    ADD COLUMN `seoTitle` VARCHAR(200) NULL,
    ADD COLUMN `version` INTEGER NOT NULL DEFAULT 0;

-- Nội dung cũ là chữ thuần, đoạn cách nhau một dòng trống. Từ nay lưu HTML.
UPDATE `Post` SET `content` = REPLACE(TRIM(`content`), '\r\n', '\n');
UPDATE `Post` SET `content` = REPLACE(REPLACE(REPLACE(`content`, '&', '&amp;'), '<', '&lt;'), '>', '&gt;');
UPDATE `Post` SET `content` = CONCAT('<p>', REPLACE(REGEXP_REPLACE(`content`, '\n{2,}', '</p><p>'), '\n', '<br />'), '</p>') WHERE `content` <> '';
UPDATE `Post` SET `hasVideo` = `youtubeUrl` IS NOT NULL, `editedAt` = `updatedAt`;

-- CreateTable
CREATE TABLE `Media` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `kind` ENUM('IMAGE', 'VIDEO') NOT NULL,
    `fileName` VARCHAR(120) NOT NULL,
    `originalName` VARCHAR(200) NOT NULL,
    `size` INTEGER NOT NULL,
    `width` INTEGER NULL,
    `height` INTEGER NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `Media_fileName_key`(`fileName`),
    INDEX `Media_kind_id_idx`(`kind`, `id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `Post` ADD CONSTRAINT `Post_coverId_fkey` FOREIGN KEY (`coverId`) REFERENCES `Media`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
