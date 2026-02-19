-- Database upgrade for Staff Panel enhancements
-- Run this migration to add multi-service counter assignment

-- Check if counter_services table already exists
CREATE TABLE IF NOT EXISTS counter_services (
  id INT PRIMARY KEY AUTO_INCREMENT,
  counter_id INT NOT NULL,
  service_id INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY unique_counter_service (counter_id, service_id),
  FOREIGN KEY (counter_id) REFERENCES counters(id) ON DELETE CASCADE,
  FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE CASCADE,
  KEY idx_counter (counter_id),
  KEY idx_service (service_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Migrate existing service assignments from counters table to counter_services
INSERT IGNORE INTO counter_services (counter_id, service_id)
SELECT id, service_id FROM counters;

-- Add drag_drop_enabled field to counters (if not exists)
ALTER TABLE counters ADD COLUMN drag_drop_enabled BOOLEAN DEFAULT TRUE AFTER service_id;
-- If the above fails, it's because the column already exists - that's okay

-- Add transfer_history table for tracking ticket transfers between counters
CREATE TABLE IF NOT EXISTS ticket_transfers (
  id INT PRIMARY KEY AUTO_INCREMENT,
  ticket_id INT NOT NULL,
  from_counter_id INT NULL,
  to_counter_id INT NOT NULL,
  transferred_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  transferred_by INT NOT NULL,
  reason VARCHAR(255),
  FOREIGN KEY (ticket_id) REFERENCES tickets(id),
  FOREIGN KEY (from_counter_id) REFERENCES counters(id),
  FOREIGN KEY (to_counter_id) REFERENCES counters(id),
  KEY idx_ticket (ticket_id),
  KEY idx_from_counter (from_counter_id),
  KEY idx_to_counter (to_counter_id),
  KEY idx_transferred_at (transferred_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Add notification preferences table
CREATE TABLE IF NOT EXISTS notification_preferences (
  id INT PRIMARY KEY AUTO_INCREMENT,
  counter_id INT NOT NULL UNIQUE,
  sound_enabled BOOLEAN DEFAULT TRUE,
  sound_type ENUM('bell', 'chime', 'alarm', 'beep') DEFAULT 'chime',
  flash_enabled BOOLEAN DEFAULT TRUE,
  flash_color VARCHAR(10) DEFAULT '#FFD700',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (counter_id) REFERENCES counters(id) ON DELETE CASCADE,
  KEY idx_counter (counter_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Insert default notification preferences for all counters
INSERT IGNORE INTO notification_preferences (counter_id)
SELECT id FROM counters;

-- Create composite index for better performance on ticket queries
CREATE INDEX idx_tickets_service_status_date ON tickets(service_id, status, created_at DESC);
