-- COMPASS Queue Management System Database Schema
-- Create the database
CREATE DATABASE IF NOT EXISTS compass_qms;
USE compass_qms;

-- Services table
CREATE TABLE IF NOT EXISTS services (
  id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL,
  code VARCHAR(10) NOT NULL UNIQUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  KEY idx_code (code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Counters table
CREATE TABLE IF NOT EXISTS counters (
  id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tickets table
CREATE TABLE IF NOT EXISTS tickets (
  id INT PRIMARY KEY AUTO_INCREMENT,
  ticket_number VARCHAR(20) NOT NULL,
  service_id INT NOT NULL,
  counter_id INT NULL,
  priority ENUM('normal', 'pwd', 'senior', 'vip') DEFAULT 'normal',
  status ENUM('waiting', 'serving', 'done', 'skipped') DEFAULT 'waiting',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  called_at TIMESTAMP NULL,
  completed_at TIMESTAMP NULL,
  FOREIGN KEY (service_id) REFERENCES services(id),
  FOREIGN KEY (counter_id) REFERENCES counters(id),
  KEY idx_service (service_id),
  KEY idx_status (status),
  KEY idx_priority (priority),
  KEY idx_created_date (created_at),
  KEY idx_counter (counter_id),
  KEY idx_service_priority_status (service_id, priority, status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Insert default services
INSERT INTO services (name, code) VALUES
  ('Registration', 'REG'),
  ('Documents', 'DOC'),
  ('Inquiry', 'INQ');

-- Insert default counters (8 counters, each can handle any service)
INSERT INTO counters (name) VALUES
  ('Counter 1'),
  ('Counter 2'),
  ('Counter 3'),
  ('Counter 4'),
  ('Counter 5'),
  ('Counter 6'),
  ('Counter 7'),
  ('Counter 8');

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_ticket_service_date ON tickets(service_id, created_at);
CREATE INDEX IF NOT EXISTS idx_ticket_status_date ON tickets(status, created_at);
