-- Display Screen Upgrades Migration

-- Service color codes table
CREATE TABLE IF NOT EXISTS service_colors (
  id INT PRIMARY KEY AUTO_INCREMENT,
  service_id INT NOT NULL UNIQUE,
  color_primary VARCHAR(7) NOT NULL DEFAULT '#667eea',
  color_secondary VARCHAR(7) NOT NULL DEFAULT '#764ba2',
  color_text VARCHAR(7) NOT NULL DEFAULT '#ffffff',
  icon_emoji VARCHAR(10) DEFAULT '🎫',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE CASCADE,
  KEY idx_service (service_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;



-- Announcements table for scrolling messages
CREATE TABLE IF NOT EXISTS announcements (
  id INT PRIMARY KEY AUTO_INCREMENT,
  message VARCHAR(500) NOT NULL,
  message_type ENUM('info', 'warning', 'urgent', 'regular') DEFAULT 'regular',
  active BOOLEAN DEFAULT TRUE,
  start_date DATETIME DEFAULT CURRENT_TIMESTAMP,
  end_date DATETIME NULL,
  priority INT DEFAULT 1,
  created_by INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_active (active),
  KEY idx_priority (priority),
  KEY idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Display screens table
CREATE TABLE IF NOT EXISTS display_screens (
  id INT PRIMARY KEY AUTO_INCREMENT,
  screen_name VARCHAR(100) NOT NULL,
  screen_location VARCHAR(255),
  screen_code VARCHAR(20) UNIQUE,
  service_id INT,
  display_type ENUM('main', 'secondary', 'announcement') DEFAULT 'main',
  layout ENUM('vertical', 'horizontal') DEFAULT 'vertical',
  active BOOLEAN DEFAULT TRUE,
  last_seen TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (service_id) REFERENCES services(id),
  KEY idx_active (active),
  KEY idx_screen_code (screen_code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Insert default service color codes
INSERT IGNORE INTO service_colors (service_id, color_primary, color_secondary, icon_emoji)
VALUES 
  (1, '#4CAF50', '#45a049', '📋'),  -- Registration (Green)
  (2, '#FF9800', '#F57C00', '📄'),  -- Documents (Orange)
  (3, '#9C27B0', '#7B1FA2', '❓');  -- Inquiry (Purple)

-- Insert default announcements
INSERT IGNORE INTO announcements (message, message_type, priority)
VALUES 
  ('Welcome to COMPASS Maritime Training Center', 'info', 1),
  ('Maintain social distancing. Thank you for your patience!', 'info', 2),
  ('Please keep your belongings with you at all times', 'info', 3);

-- Create composite index for display screen queries
CREATE INDEX idx_display_screens_active_location ON display_screens(active, screen_location);
