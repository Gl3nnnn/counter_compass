const express = require('express');
const TicketController = require('../controllers/TicketController');
const TicketModel = require('../models/TicketModel');
const { ServiceModel, CounterModel } = require('../models/ServiceModel');

const { verifyToken, requireRole } = require('../middleware/auth');
const router = express.Router();

// Ticket routes
router.post('/tickets/generate', TicketController.generateTicket);
// Get currently serving tickets for display screens (placed before the ticket_id route)
router.get('/tickets/now-serving', async (req, res) => {
  try {
    const pool = require('../config/database');
    const connection = await pool.getConnection();

    try {
      const [tickets] = await connection.execute(`
        SELECT t.*, s.name as service_name, s.code, c.name as counter_name,
               sc.color_primary, sc.color_secondary, sc.color_text, sc.icon_emoji
        FROM tickets t
        JOIN services s ON t.service_id = s.id
        LEFT JOIN counters c ON t.counter_id = c.id
        LEFT JOIN service_colors sc ON t.service_id = sc.service_id
        WHERE t.status = 'serving' AND t.counter_id IS NOT NULL
        ORDER BY t.called_at DESC
      `);

      const servingByCounter = {};
      tickets.forEach(ticket => {
        servingByCounter[ticket.counter_id] = {
          id: ticket.id,
          ticket_number: ticket.ticket_number,
          counter_id: ticket.counter_id,
          service_id: ticket.service_id,
          code: ticket.code,
          name: ticket.service_name,
          priority: ticket.priority,
          status: ticket.status,
          called_at: ticket.called_at,
          completed_at: ticket.completed_at,
          created_at: ticket.created_at,
          color_primary: ticket.color_primary || '#667eea',
          color_secondary: ticket.color_secondary || '#764ba2',
          color_text: ticket.color_text || '#ffffff',
          icon_emoji: ticket.icon_emoji || '🎫'
        };
      });

      res.json(servingByCounter);
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('Error getting currently serving tickets:', error);
    res.status(500).json({ error: 'Error getting currently serving tickets' });
  }
});

router.get('/tickets/:ticket_id', TicketController.getTicket);
router.post('/tickets/call-next', TicketController.callNext);
router.post('/tickets/complete', TicketController.completeTicket);
router.post('/tickets/recall', TicketController.recallTicket);
router.post('/tickets/skip', TicketController.skipTicket);
router.post('/tickets/pass', TicketController.passTicket);
router.get('/tickets/recent/served', TicketController.getRecentServed);

// Service routes
router.get('/services', async (req, res) => {
  try {
    const services = await ServiceModel.getAllServices();
    res.json(services);
  } catch (error) {
    console.error('Error getting services:', error);
    res.status(500).json({ error: 'Error getting services' });
  }
});

router.get('/services/:service_id/queue', TicketController.getQueueStatus);
router.get('/services/:service_id/wait-time', async (req, res) => {
  try {
    const { service_id } = req.params;
    const waitTime = await TicketModel.getEstimatedWaitTime(service_id);
    res.json(waitTime);
  } catch (error) {
    console.error('Error getting wait time:', error);
    res.status(500).json({ error: 'Error getting wait time' });
  }
});

// Counter routes
router.get('/counters', async (req, res) => {
  try {
    const counters = await CounterModel.getAllCounters();
    res.json(counters);
  } catch (error) {
    console.error('Error getting counters:', error);
    res.status(500).json({ error: 'Error getting counters' });
  }
});

router.get('/counters/:counter_id', async (req, res) => {
  try {
    const { counter_id } = req.params;
    const counter = await CounterModel.getCounterById(counter_id);
    if (!counter) {
      return res.status(404).json({ error: 'Counter not found' });
    }
    res.json(counter);
  } catch (error) {
    console.error('Error getting counter:', error);
    res.status(500).json({ error: 'Error getting counter' });
  }
});



// Ticket transfer routes (drag-drop)
router.post('/tickets/transfer', async (req, res) => {
  try {
    const { ticket_id, from_counter_id, to_counter_id, transferred_by } = req.body;

    if (!ticket_id || !to_counter_id || !transferred_by) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const pool = require('../config/database');
    const connection = await pool.getConnection();

    try {
      // Update ticket counter and status
      await connection.execute(
        'UPDATE tickets SET counter_id = ?, status = "serving", called_at = NOW() WHERE id = ?',
        [to_counter_id, ticket_id]
      );

      // Record transfer history
      await connection.execute(
        `INSERT INTO ticket_transfers (ticket_id, from_counter_id, to_counter_id, transferred_by)
         VALUES (?, ?, ?, ?)`,
        [ticket_id, from_counter_id || null, to_counter_id, transferred_by]
      );

      // Get updated ticket info
      const [ticketRows] = await connection.execute(
        `SELECT t.*, s.name as service_name, s.code, c.name as counter_name
         FROM tickets t
         JOIN services s ON t.service_id = s.id
         LEFT JOIN counters c ON t.counter_id = c.id
         WHERE t.id = ?`,
        [ticket_id]
      );

      const ticket = ticketRows[0];

      // Emit socket event to target counter
      const io = require('../server').io;
      io.to(`counter-${to_counter_id}`).emit('ticket-transferred', {
        ticket,
        from_counter_id,
        to_counter_id,
        transferred_by
      });

      // Emit to display screens
      io.to('display-screens').emit('ticket-now-serving', {
        id: ticket.id,
        ticket_number: ticket.ticket_number,
        counter_id: to_counter_id,
        service_id: ticket.service_id,
        code: ticket.code,
        name: ticket.service_name,
        priority: ticket.priority,
        called_at: ticket.called_at,
        status: ticket.status
      });

      res.json({ success: true, message: 'Ticket transferred successfully' });
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('Error transferring ticket:', error);
    res.status(500).json({ error: 'Error transferring ticket' });
  }
});

// Get ticket transfer history
router.get('/tickets/:ticket_id/transfers', async (req, res) => {
  try {
    const { ticket_id } = req.params;
    const pool = require('../config/database');
    const connection = await pool.getConnection();
    
    try {
      const [transfers] = await connection.execute(
        `SELECT tt.*, c1.name as from_counter_name, c2.name as to_counter_name
         FROM ticket_transfers tt
         LEFT JOIN counters c1 ON tt.from_counter_id = c1.id
         JOIN counters c2 ON tt.to_counter_id = c2.id
         WHERE tt.ticket_id = ?
         ORDER BY tt.transferred_at DESC`,
        [ticket_id]
      );
      res.json(transfers);
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('Error getting ticket transfers:', error);
    res.status(500).json({ error: 'Error getting ticket transfers' });
  }
});

// Get ticket history (completed tickets)
router.get('/tickets/history/daily', async (req, res) => {
  try {
    const { date, counter_id, service_id, limit = 50 } = req.query;
    const pool = require('../config/database');
    const connection = await pool.getConnection();
    
    try {
      let query = `
        SELECT t.*, s.name as service_name, c.name as counter_name
        FROM tickets t
        JOIN services s ON t.service_id = s.id
        LEFT JOIN counters c ON t.counter_id = c.id
        WHERE t.status = 'done'
      `;
      const params = [];

      if (date) {
        query += ` AND DATE(t.completed_at) = ?`;
        params.push(date);
      } else {
        // Default to today
        query += ` AND DATE(t.completed_at) = CURDATE()`;
      }

      if (counter_id) {
        query += ` AND t.counter_id = ?`;
        params.push(counter_id);
      }

      if (service_id) {
        query += ` AND t.service_id = ?`;
        params.push(service_id);
      }

      query += ` ORDER BY t.completed_at DESC LIMIT ?`;
      params.push(parseInt(limit) || 50);

      const [tickets] = await connection.execute(query, params);
      res.json(tickets);
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('Error getting ticket history:', error);
    res.status(500).json({ error: 'Error getting ticket history' });
  }
});

// Get counter services (multi-service support)
router.get('/counters/:counter_id/services', async (req, res) => {
  try {
    const { counter_id } = req.params;
    const services = await CounterModel.getCounterServices(counter_id);
    res.json(services);
  } catch (error) {
    console.error('Error getting counter services:', error);
    res.status(500).json({ error: 'Error getting counter services' });
  }
});

// Get notification preferences
router.get('/counters/:counter_id/notifications', async (req, res) => {
  try {
    const { counter_id } = req.params;
    const pool = require('../config/database');
    const connection = await pool.getConnection();
    
    try {
      const [prefs] = await connection.execute(
        'SELECT * FROM notification_preferences WHERE counter_id = ?',
        [counter_id]
      );
      res.json(prefs[0] || { counter_id, sound_enabled: true, sound_type: 'chime', flash_enabled: true });
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('Error getting notification preferences:', error);
    res.status(500).json({ error: 'Error getting notification preferences' });
  }
});

// Update notification preferences
router.post('/counters/:counter_id/notifications', async (req, res) => {
  try {
    const { counter_id } = req.params;
    const { sound_enabled, sound_type, flash_enabled, flash_color } = req.body;
    const pool = require('../config/database');
    const connection = await pool.getConnection();
    
    try {
      await connection.execute(
        `INSERT INTO notification_preferences (counter_id, sound_enabled, sound_type, flash_enabled, flash_color)
         VALUES (?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
         sound_enabled = ?, sound_type = ?, flash_enabled = ?, flash_color = ?`,
        [counter_id, sound_enabled, sound_type, flash_enabled, flash_color,
         sound_enabled, sound_type, flash_enabled, flash_color]
      );
      res.json({ success: true, message: 'Notification preferences updated' });
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('Error updating notification preferences:', error);
    res.status(500).json({ error: 'Error updating notification preferences' });
  }
});

// ===== DISPLAY SCREEN ENDPOINTS =====

// Get all service colors
router.get('/services/colors', async (req, res) => {
  try {
    const pool = require('../config/database');
    const connection = await pool.getConnection();
    
    try {
      const [colors] = await connection.execute(`
        SELECT sc.*, s.name, s.code FROM service_colors sc
        JOIN services s ON sc.service_id = s.id
        ORDER BY sc.service_id
      `);
      res.json(colors);
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('Error getting service colors:', error);
    res.status(500).json({ error: 'Error getting service colors' });
  }
});

// Get active announcements
router.get('/announcements', async (req, res) => {
  try {
    const pool = require('../config/database');
    const connection = await pool.getConnection();
    
    try {
      const [announcements] = await connection.execute(`
        SELECT * FROM announcements 
        WHERE active = TRUE 
        AND (end_date IS NULL OR end_date > NOW())
        ORDER BY priority DESC, created_at DESC
        LIMIT 10
      `);
      res.json(announcements);
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('Error getting announcements:', error);
    res.status(500).json({ error: 'Error getting announcements' });
  }
});

// Create announcement (admin)
router.post('/announcements', verifyToken, requireRole('admin'), async (req, res) => {
  try {
    const { message, message_type, priority, end_date } = req.body;
    const pool = require('../config/database');
    const connection = await pool.getConnection();
    
    try {
      const [result] = await connection.execute(
        `INSERT INTO announcements (message, message_type, priority, end_date)
         VALUES (?, ?, ?, ?)`,
        [message, message_type || 'regular', priority || 1, end_date || null]
      );
      res.json({ id: result.insertId, message: 'Announcement created' });
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('Error creating announcement:', error);
    res.status(500).json({ error: 'Error creating announcement' });
  }
});

// Get or register display screen
router.post('/display-screens/register', async (req, res) => {
  try {
    const { screen_name, screen_location, screen_code, display_type } = req.body;
    const pool = require('../config/database');
    const connection = await pool.getConnection();
    
    try {
      // Check if screen exists
      const [existing] = await connection.execute(
        'SELECT * FROM display_screens WHERE screen_code = ?',
        [screen_code]
      );
      
      if (existing.length > 0) {
        // Update last_seen
        await connection.execute(
          'UPDATE display_screens SET last_seen = NOW() WHERE screen_code = ?',
          [screen_code]
        );
        return res.json({ id: existing[0].id, screen_code, status: 'updated' });
      }
      
      // Create new screen
      const [result] = await connection.execute(
        `INSERT INTO display_screens (screen_name, screen_location, screen_code, display_type)
         VALUES (?, ?, ?, ?)`,
        [screen_name, screen_location, screen_code, display_type || 'main']
      );
      
      res.json({ id: result.insertId, screen_code, status: 'created' });
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('Error registering display screen:', error);
    res.status(500).json({ error: 'Error registering display screen' });
  }
});

// Get all active display screens
router.get('/display-screens', async (req, res) => {
  try {
    const pool = require('../config/database');
    const connection = await pool.getConnection();
    
    try {
      const [screens] = await connection.execute(`
        SELECT ds.*, s.name as service_name, s.code as service_code
        FROM display_screens ds
        LEFT JOIN services s ON ds.service_id = s.id
        WHERE ds.active = TRUE
        ORDER BY ds.screen_location
      `);
      res.json(screens);
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('Error getting display screens:', error);
    res.status(500).json({ error: 'Error getting display screens' });
  }
});

// Get display screen details
router.get('/display-screens/:screen_code', async (req, res) => {
  try {
    const { screen_code } = req.params;
    const pool = require('../config/database');
    const connection = await pool.getConnection();

    try {
      const [screens] = await connection.execute(
        `SELECT ds.*, s.name as service_name
         FROM display_screens ds
         LEFT JOIN services s ON ds.service_id = s.id
         WHERE ds.screen_code = ?`,
        [screen_code]
      );

      if (screens.length === 0) {
        return res.status(404).json({ error: 'Screen not found' });
      }

      res.json(screens[0]);
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('Error getting display screen:', error);
    res.status(500).json({ error: 'Error getting display screen' });
  }
});

module.exports = router;
