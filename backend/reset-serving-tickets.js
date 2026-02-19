require('dotenv').config();
const mysql = require('mysql2/promise');

(async () => {
  try {
    const pool = mysql.createPool({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'compass_qms',
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0
    });

    const connection = await pool.getConnection();

    try {
      // Clear old serving tickets back to waiting status
      const [result] = await connection.execute(
        `UPDATE tickets SET status = 'waiting', counter_id = NULL WHERE status = 'serving'`
      );

      console.log(`✅ Reset ${result.affectedRows} serving tickets to waiting status`);

      // Verify
      const [remaining] = await connection.execute(
        `SELECT COUNT(*) as count FROM tickets WHERE status = 'serving'`
      );

      console.log(`📊 Remaining serving tickets: ${remaining[0].count}`);
    } finally {
      connection.release();
      await pool.end();
    }
  } catch (error) {
    console.error('❌ Error resetting tickets:', error.message);
    process.exit(1);
  }
})();
