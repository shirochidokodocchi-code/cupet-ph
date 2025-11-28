-- Database initialization for CuPet PH (MySQL / XAMPP)
-- Run this in phpMyAdmin or via mysql CLI to create the database and users table.

CREATE DATABASE IF NOT EXISTS `cupet_ph` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `cupet_ph`;

-- Users table for authentication
CREATE TABLE IF NOT EXISTS `users` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `full_name` VARCHAR(255) NOT NULL,
  `email` VARCHAR(255) NOT NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `phone` VARCHAR(50) DEFAULT NULL,
  `address` TEXT DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `last_login` TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Example: insert a test user (generate password hash in PHP with password_hash)
-- INSERT INTO `users` (`full_name`,`email`,`password_hash`) VALUES ('Test User','test@example.com','<PASSWORD_HASH_FROM_PHP>');
