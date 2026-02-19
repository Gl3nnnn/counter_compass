const mysql = require('mysql2/promise');
require('dotenv').config();

async function populateServiceColors() {
  let connection;
  try {
    console.log('🔌 Connecting to database...');
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'compass_qms',
      port: process.env.DB_PORT || 3306,
    });

    console.log('✅ Connected\n');

    // Check if service_colors table exists
    const [tables] = await connection.query("SHOW TABLES LIKE 'service_colors'");
    if (tables.length === 0) {
      console.log('⚠️  service_colors table does not exist. Creating...\n');
      
      await connection.query(`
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
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
      `);
      
      console.log('✅ service_colors table created\n');
    }

    // Check existing colors
    const [existingColors] = await connection.query('SELECT * FROM service_colors');
    console.log(`📊 Current service colors: ${existingColors.length}\n`);

    if (existingColors.length === 0) {
      console.log('📝 Populating service colors for all services...\n');
      
      const colorData = [
        { service_id: 1, color_primary: '#2196F3', color_secondary: '#1976D2', color_text: '#ffffff', icon_emoji: '📋' },
        { service_id: 2, color_primary: '#4CAF50', color_secondary: '#388E3C', color_text: '#ffffff', icon_emoji: '📄' },
        { service_id: 3, color_primary: '#FF9800', color_secondary: '#F57C00', color_text: '#ffffff', icon_emoji: '❓' }
      ];

      for (const color of colorData) {
        try {
          await connection.query(
            'INSERT IGNORE INTO service_colors (service_id, color_primary, color_secondary, color_text, icon_emoji) VALUES (?, ?, ?, ?, ?)',
            [color.service_id, color.color_primary, color.color_secondary, color.color_text, color.icon_emoji]
          );
          console.log(`   ✓ Service ${color.service_id}: ${color.icon_emoji} ${color.color_primary}`);
        } catch (error) {
          console.log(`   ℹ️  Service ${color.service_id} already has colors`);
        }
      }

      console.log('\n✅ Service colors populated successfully!\n');
    } else {
      console.log('✅ Service colors already exist:\n');
      for (const color of existingColors) {
        console.log(`   ✓ Service ${color.service_id}: ${color.icon_emoji} ${color.color_primary}`);
      }
      console.log();
    }

    await connection.end();
    process.exit(0);
  } catch (error) {
    console.error('\n❌ Error:\n');
    console.error(`   ${error.message}`);
    if (error.code) console.error(`   Code: ${error.code}`);
    if (error.sqlMessage) console.error(`   SQL: ${error.sqlMessage}`);
    
    if (connection) {
      try {
        await connection.end();
      } catch (e) {
        // Ignore cleanup errors
      }
    }
    process.exit(1);
  }
}

populateServiceColors();
