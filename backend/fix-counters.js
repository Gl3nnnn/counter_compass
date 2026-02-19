const mysql = require('mysql2/promise');
require('dotenv').config();

async function fixCounters() {
  let conn;
  try {
    conn = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'compass_qms',
      port: process.env.DB_PORT || 3306,
      multipleStatements: true
    });

    console.log('🔌 Connected to compass_qms');

    // Attempt to drop foreign key and service_id column if present
    try {
      console.log('🔧 Checking counters table structure...');
      // Drop foreign key if exists
      await conn.query(`SET @fkname := (
        SELECT CONSTRAINT_NAME
        FROM information_schema.KEY_COLUMN_USAGE
        WHERE TABLE_SCHEMA = DATABASE()
          AND TABLE_NAME = 'counters'
          AND COLUMN_NAME = 'service_id'
        LIMIT 1
      );
      SET @s = CONCAT('ALTER TABLE counters DROP FOREIGN KEY ', IFNULL(@fkname,''));
      PREPARE stmt FROM @s; EXECUTE stmt; DEALLOCATE PREPARE stmt;`);
    } catch (e) {
      // ignore errors
    }

    try {
      await conn.query("ALTER TABLE counters DROP COLUMN IF EXISTS service_id;");
    } catch (e) {
      // ignore
    }

    // Ensure 8 counters exist (by name)
    const [rows] = await conn.query("SELECT COUNT(*) as c FROM counters");
    const count = rows[0].c || 0;
    if (count >= 8) {
      console.log(`ℹ️  Counters already present (${count})`);
    } else {
      console.log(`➕ Inserting ${8 - count} missing counters`);
      const names = [];
      for (let i = count + 1; i <= 8; i++) names.push([`Counter ${i}`]);
      if (names.length > 0) {
        await conn.query("INSERT INTO counters (name) VALUES ?", [names]);
      }
    }

    console.log('✅ Counters fixed');
    await conn.end();
    process.exit(0);
  } catch (error) {
    console.error('❌ Failed to fix counters:', error.message || error);
    if (conn) try { await conn.end(); } catch(e){}
    process.exit(1);
  }
}

fixCounters();
