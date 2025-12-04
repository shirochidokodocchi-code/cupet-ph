-- db.sql
CREATE DATABASE IF NOT EXISTS pet_adoption
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE pet_adoption;

CREATE TABLE IF NOT EXISTS adoption_applications (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(150) NOT NULL,
  email VARCHAR(150) NOT NULL,
  phone VARCHAR(50) NOT NULL,
  age INT UNSIGNED NOT NULL,
  address TEXT NOT NULL,
  housing_type ENUM('House','Apartment','Condo','Townhouse','Other') NOT NULL,
  has_other_pets TINYINT(1) NOT NULL DEFAULT 0,
  previous_experience TEXT,
  motivation TEXT,
  status ENUM('pending','approved','rejected') NOT NULL DEFAULT 'pending',
  submitted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX (email),
  INDEX (status)
);
