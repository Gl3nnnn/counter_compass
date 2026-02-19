const pool = require('../config/database');
const bcrypt = require('bcrypt');

class UserModel {
  // Create a new user (password will be hashed)
  static async createUser(username, password, role = 'staff') {
    const connection = await pool.getConnection();
    try {
      const hashed = await bcrypt.hash(password, 10);
      const [result] = await connection.execute(
        `INSERT INTO users (username, password_hash, role, created_at)
         VALUES (?, ?, ?, NOW())`,
        [username, hashed, role]
      );
      return { id: result.insertId, username, role };
    } finally {
      connection.release();
    }
  }

  static async findByUsername(username) {
    const connection = await pool.getConnection();
    try {
      const [rows] = await connection.execute(
        'SELECT * FROM users WHERE username = ? LIMIT 1',
        [username]
      );
      return rows[0] || null;
    } finally {
      connection.release();
    }
  }

  static async verifyPassword(user, password) {
    if (!user) return false;
    return bcrypt.compare(password, user.password_hash);
  }
}

module.exports = UserModel;
