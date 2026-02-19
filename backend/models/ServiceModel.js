const pool = require('../config/database');

class ServiceModel {
  // Get all services
  static async getAllServices() {
    const connection = await pool.getConnection();
    try {
      const [rows] = await connection.execute(
        `SELECT * FROM services ORDER BY id ASC`
      );
      return rows;
    } finally {
      connection.release();
    }
  }

  // Get service by ID
  static async getServiceById(id) {
    const connection = await pool.getConnection();
    try {
      const [rows] = await connection.execute(
        `SELECT * FROM services WHERE id = ?`,
        [id]
      );
      return rows[0] || null;
    } finally {
      connection.release();
    }
  }

  // Get service by code
  static async getServiceByCode(code) {
    const connection = await pool.getConnection();
    try {
      const [rows] = await connection.execute(
        `SELECT * FROM services WHERE code = ?`,
        [code]
      );
      return rows[0] || null;
    } finally {
      connection.release();
    }
  }
}

class CounterModel {
  // Get all counters
  static async getAllCounters() {
    const connection = await pool.getConnection();
    try {
      const [rows] = await connection.execute(
        `SELECT c.id, c.name FROM counters c
         ORDER BY c.id ASC`
      );
      return rows;
    } finally {
      connection.release();
    }
  }

  // Get counter by ID
  static async getCounterById(id) {
    const connection = await pool.getConnection();
    try {
      const [rows] = await connection.execute(
        `SELECT c.id, c.name FROM counters c
         WHERE c.id = ?`,
        [id]
      );
      return rows[0] || null;
    } finally {
      connection.release();
    }
  }
}

module.exports = { ServiceModel, CounterModel };
