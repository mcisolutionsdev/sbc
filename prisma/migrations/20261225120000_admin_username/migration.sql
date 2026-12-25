-- Tài khoản đã có thì tên đăng nhập là email cũ, nên vẫn đăng nhập được như trước.
ALTER TABLE `AdminUser` ADD COLUMN `username` VARCHAR(191) NULL;
UPDATE `AdminUser` SET `username` = `email`;
ALTER TABLE `AdminUser` MODIFY `username` VARCHAR(191) NOT NULL;

DROP INDEX `AdminUser_email_key` ON `AdminUser`;
CREATE UNIQUE INDEX `AdminUser_username_key` ON `AdminUser`(`username`);
