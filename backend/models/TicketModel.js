const pool = require('../config/database');

class TicketModel {
  // Generate new ticket
  static async generateTicket(service_id, counter_id = null, priority = 'normal') {
    const connection = await pool.getConnection();
    try {
      // Get today's count for this service
      const [rows] = await connection.execute(
        `SELECT COUNT(*) as count FROM tickets 
         WHERE service_id = ? AND DATE(created_at) = CURDATE()`,
        [service_id]
      );
      
      const count = rows[0].count + 1;
      const ticket_number = String(count).padStart(3, '0');
      
      // Get service code
      const [service] = await connection.execute(
        `SELECT code FROM services WHERE id = ?`,
        [service_id]
      );
      
      const full_ticket_number = `CMP-${service[0].code}-${ticket_number}`;
      
      // Insert ticket with priority
      const [result] = await connection.execute(
        `INSERT INTO tickets (ticket_number, service_id, counter_id, priority, status, created_at) 
         VALUES (?, ?, ?, ?, ?, NOW())`,
        [full_ticket_number, service_id, counter_id, priority, 'waiting']
      );
      
      return {
        id: result.insertId,
        ticket_number: full_ticket_number,
        service_id,
        counter_id,
        priority,
        status: 'waiting',
        created_at: new Date()
      };
    } finally {
      connection.release();
    }
  }

  // Get all waiting and skipped tickets for a service (respects priority)
  // If service_id is null/undefined, return across all services
  static async getWaitingTickets(service_id = null) {
    const connection = await pool.getConnection();
    try {
      let baseQuery = `SELECT t.*, s.code, s.name FROM tickets t
         JOIN services s ON t.service_id = s.id
         WHERE t.status IN ('waiting', 'skipped')`;

      const params = [];
      if (service_id) {
        baseQuery += ` AND t.service_id = ?`;
        params.push(service_id);
      }

      baseQuery += ` ORDER BY
           CASE t.priority
             WHEN 'vip' THEN 1
             WHEN 'pwd' THEN 2
             WHEN 'senior' THEN 3
             ELSE 4
           END ASC,
           t.created_at ASC`;

      const [rows] = await connection.execute(baseQuery, params);
      return rows;
    } finally {
      connection.release();
    }
  }

  // Calculate estimated wait time in seconds
  static async getEstimatedWaitTime(service_id) {
    const connection = await pool.getConnection();
    try {
      // Get average service time (completed tickets in last hour)
      const [avgTime] = await connection.execute(
        `SELECT AVG(TIMESTAMPDIFF(SECOND, called_at, completed_at)) as avg_seconds 
         FROM tickets 
         WHERE service_id = ? AND completed_at IS NOT NULL 
         AND completed_at > DATE_SUB(NOW(), INTERVAL 1 HOUR)`,
        [service_id]
      );
      
      // Default to 3 minutes if no data
      const avgServiceTime = avgTime[0].avg_seconds || 180;
      
      // Count waiting tickets
      const [waitingCount] = await connection.execute(
        `SELECT COUNT(*) as count FROM tickets
         WHERE service_id = ? AND status IN ('waiting', 'serving')`,
        [service_id]
      );
      
      // Estimate: (count - 1) * average_time + current_time_of_current_ticket
      const estimatedSeconds = Math.max(0, (waitingCount[0].count - 1) * avgServiceTime);
      const estimatedMinutes = Math.ceil(estimatedSeconds / 60);
      
      return {
        estimated_minutes: estimatedMinutes,
        average_service_time: Math.ceil(avgServiceTime / 60),
        waiting_count: waitingCount[0].count
      };
    } finally {
      connection.release();
    }
  }

  // Get ticket by ID
  static async getTicketById(id) {
    const connection = await pool.getConnection();
    try {
      const [rows] = await connection.execute(
        `SELECT t.*, s.code, s.name FROM tickets t
         JOIN services s ON t.service_id = s.id
         WHERE t.id = ?`,
        [id]
      );
      return rows[0] || null;
    } finally {
      connection.release();
    }
  }

  // Update ticket status
  static async updateTicketStatus(id, status, counter_id = null) {
    const connection = await pool.getConnection();
    try {
      let query = `UPDATE tickets SET status = ?`;
      let params = [status];

      if (status === 'serving') {
        query += `, called_at = NOW(), counter_id = ?`;
        params.push(counter_id);
      } else if (status === 'done') {
        query += `, completed_at = NOW()`;
      } else if (status === 'waiting' || status === 'skipped') {
        query += `, counter_id = NULL`;
      }

      query += ` WHERE id = ?`;
      params.push(id);

      await connection.execute(query, params);

      return await this.getTicketById(id);
    } finally {
      connection.release();
    }
  }

  // Mark a ticket as skipped (makes it available to other counters but flag as skipped)
  static async skipTicket(id) {
    const connection = await pool.getConnection();
    try {
      await connection.execute(
        `UPDATE tickets SET status = 'skipped', counter_id = NULL WHERE id = ?`,
        [id]
      );
      return await this.getTicketById(id);
    } finally {
      connection.release();
    }
  }

  // Pass a ticket: return it back to waiting queue (clears counter and called_at)
  static async passTicket(id) {
    const connection = await pool.getConnection();
    try {
      await connection.execute(
        `UPDATE tickets SET status = 'waiting', counter_id = NULL, called_at = NULL WHERE id = ?`,
        [id]
      );
      return await this.getTicketById(id);
    } finally {
      connection.release();
    }
  }

  // Get queue stats
  static async getQueueStats(service_id) {
    const connection = await pool.getConnection();
    try {
      const [rows] = await connection.execute(
        `SELECT
          status,
          COUNT(*) as count
         FROM tickets
         WHERE service_id = ? AND DATE(created_at) = CURDATE()
         GROUP BY status`,
        [service_id]
      );

      const stats = {
        waiting: 0,
        serving: 0,
        done: 0,
        skipped: 0
      };

      rows.forEach(row => {
        stats[row.status] = row.count;
      });

      return stats;
    } finally {
      connection.release();
    }
  }

  // Get overall queue stats for all services
  static async getOverallQueueStats() {
    const connection = await pool.getConnection();
    try {
      const [rows] = await connection.execute(
        `SELECT
          s.code,
          s.name,
          COUNT(CASE WHEN t.status = 'waiting' THEN 1 END) as waiting,
          COUNT(CASE WHEN t.status = 'serving' THEN 1 END) as serving,
          COUNT(CASE WHEN t.status = 'done' THEN 1 END) as done,
          COUNT(CASE WHEN t.status = 'skipped' THEN 1 END) as skipped
         FROM services s
         LEFT JOIN tickets t ON s.id = t.service_id AND DATE(t.created_at) = CURDATE()
         GROUP BY s.id, s.code, s.name
         ORDER BY s.id ASC`,
        []
      );

      return rows;
    } finally {
      connection.release();
    }
  }

  // Get today's served tickets (last 3)
  static async getRecentServedTickets(limit = 3) {
    const connection = await pool.getConnection();
    try {
      const [rows] = await connection.execute(
        `SELECT t.*, s.code, s.name, c.name as counter_name FROM tickets t
         JOIN services s ON t.service_id = s.id
         LEFT JOIN counters c ON t.counter_id = c.id
         WHERE t.status = 'done' AND DATE(t.created_at) = CURDATE()
         ORDER BY t.completed_at DESC
         LIMIT ?`,
        [limit]
      );
      return rows;
    } finally {
      connection.release();
    }
  }

  // Get currently serving ticket
  static async getCurrentServingTicket(counter_id) {
    const connection = await pool.getConnection();
    try {
      const [rows] = await connection.execute(
        `SELECT t.*, s.code, s.name FROM tickets t
         JOIN services s ON t.service_id = s.id
         WHERE t.counter_id = ? AND t.status = 'serving'
         ORDER BY t.called_at DESC
         LIMIT 1`,
        [counter_id]
      );
      return rows[0] || null;
    } finally {
      connection.release();
    }
  }
}

module.exports = TicketModel;
