const pool = require('../config/database');

class ActivityLogModel {
  static async logActivity(user_id, action, metadata = null) {
    const connection = await pool.getConnection();
    try {
      await connection.execute(
        `INSERT INTO activity_logs (user_id, action, metadata, created_at)
         VALUES (?, ?, ?, NOW())`,
        [user_id || null, action, metadata ? JSON.stringify(metadata) : null]
      );
    } finally {
      connection.release();
    }
  }
}

module.exports = ActivityLogModel;
