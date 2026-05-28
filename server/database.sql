-- Create Database
CREATE DATABASE IF NOT EXISTS realtime_chat;
USE realtime_chat;

-- Create Users Table
CREATE TABLE IF NOT EXISTS `Users` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `username` VARCHAR(255) UNIQUE NOT NULL,
  `email` VARCHAR(255) UNIQUE NOT NULL,
  `password` VARCHAR(255) NOT NULL,
  `avatar` LONGTEXT NULL,
  `status` ENUM('online', 'offline') DEFAULT 'offline',
  `lastSeen` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `createdAt` DATETIME NOT NULL,
  `updatedAt` DATETIME NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Create Messages Table
CREATE TABLE IF NOT EXISTS `Messages` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `content` TEXT NOT NULL,
  `isRead` BOOLEAN DEFAULT FALSE,
  `readAt` DATETIME NULL,
  `senderId` INT NOT NULL,
  `receiverId` INT NOT NULL,
  `createdAt` DATETIME NOT NULL,
  `updatedAt` DATETIME NOT NULL,
  FOREIGN KEY (`senderId`) REFERENCES `Users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  FOREIGN KEY (`receiverId`) REFERENCES `Users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Create Calls Table
CREATE TABLE IF NOT EXISTS `Calls` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `type` ENUM('voice', 'video') NOT NULL,
  `status` ENUM('missed', 'rejected', 'completed', 'ongoing') DEFAULT 'ongoing',
  `duration` INT DEFAULT 0,
  `startedAt` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `endedAt` DATETIME NULL,
  `callerId` INT NOT NULL,
  `receiverId` INT NOT NULL,
  `createdAt` DATETIME NOT NULL,
  `updatedAt` DATETIME NOT NULL,
  FOREIGN KEY (`callerId`) REFERENCES `Users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  FOREIGN KEY (`receiverId`) REFERENCES `Users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
