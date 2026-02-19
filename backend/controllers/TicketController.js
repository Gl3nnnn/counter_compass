const TicketModel = require('../models/TicketModel');
const { ServiceModel } = require('../models/ServiceModel');

class TicketController {
  // Generate new ticket
  static async generateTicket(req, res) {
    try {
      const { service_id, priority = 'normal' } = req.body;
      
      if (!service_id) {
        return res.status(400).json({ error: 'Service ID is required' });
      }

      // Validate priority
      const validPriorities = ['normal', 'pwd', 'senior', 'vip'];
      if (!validPriorities.includes(priority)) {
        return res.status(400).json({ error: 'Invalid priority' });
      }

      const service = await ServiceModel.getServiceById(service_id);
      if (!service) {
        return res.status(404).json({ error: 'Service not found' });
      }

      const ticket = await TicketModel.generateTicket(service_id, null, priority);
      const waitTime = await TicketModel.getEstimatedWaitTime(service_id);
      
      res.status(201).json({
        ...ticket,
        estimated_wait_time: waitTime
      });
    } catch (error) {
      console.error('Error generating ticket:', error);
      res.status(500).json({ error: 'Error generating ticket' });
    }
  }

  // Get queue status for service
  static async getQueueStatus(req, res) {
    try {
      const { service_id } = req.params;
      
      const service = await ServiceModel.getServiceById(service_id);
      if (!service) {
        return res.status(404).json({ error: 'Service not found' });
      }

      const waiting = await TicketModel.getWaitingTickets(service_id);
      const stats = await TicketModel.getQueueStats(service_id);
      const waitTime = await TicketModel.getEstimatedWaitTime(service_id);
      
      res.json({
        service,
        stats,
        waiting_tickets: waiting,
        estimated_wait_time: waitTime
      });
    } catch (error) {
      console.error('Error getting queue status:', error);
      res.status(500).json({ error: 'Error getting queue status' });
    }
  }

  // Get ticket details
  static async getTicket(req, res) {
    try {
      const { ticket_id } = req.params;
      
      const ticket = await TicketModel.getTicketById(ticket_id);
      if (!ticket) {
        return res.status(404).json({ error: 'Ticket not found' });
      }

      res.json(ticket);
    } catch (error) {
      console.error('Error getting ticket:', error);
      res.status(500).json({ error: 'Error getting ticket' });
    }
  }

  // Call next ticket
  static async callNext(req, res) {
    try {
      const { service_id, counter_id } = req.body;

      if (!counter_id) {
        return res.status(400).json({ error: 'Counter ID is required' });
      }

      // If service_id provided, pick from that service; otherwise pick next across all services
      const waiting = await TicketModel.getWaitingTickets(service_id || null);
      if (waiting.length === 0) {
        return res.json({ message: 'No tickets waiting', ticket: null });
      }

      const nextTicket = waiting[0];
      const updated = await TicketModel.updateTicketStatus(
        nextTicket.id,
        'serving',
        counter_id
      );

      // Emit socket events so displays and other clients update
      try {
        const io = require('../server').io;
        io.to(`counter-${counter_id}`).emit('ticket-called', updated);
        io.to(`service-${updated.service_id}`).emit('ticket-called', updated);
        io.to('display-screens').emit('ticket-now-serving', {
          id: updated.id,
          ticket_number: updated.ticket_number,
          counter_id: counter_id,
          service_id: updated.service_id,
          code: updated.code,
          name: updated.name,
          priority: updated.priority,
          called_at: updated.called_at,
          status: updated.status
        });
      } catch (e) {
        // if socket not available, continue silently
        console.error('Socket emit error in callNext:', e.message || e);
      }

      res.json(updated);
    } catch (error) {
      console.error('Error calling next ticket:', error);
      res.status(500).json({ error: 'Error calling next ticket' });
    }
  }



  // Complete ticket
  static async completeTicket(req, res) {
    try {
      const { ticket_id } = req.body;
      
      if (!ticket_id) {
        return res.status(400).json({ error: 'Ticket ID is required' });
      }

      const ticket = await TicketModel.getTicketById(ticket_id);
      if (!ticket) {
        return res.status(404).json({ error: 'Ticket not found' });
      }

      const updated = await TicketModel.updateTicketStatus(ticket_id, 'done');
      
      // Emit socket event to update display screens
      try {
        const io = require('../server').io;
        io.to(`service-${updated.service_id}`).emit('ticket-completed', updated);
        io.to('display-screens').emit('queue-updated', {
          type: 'ticket-completed',
          ticket: updated
        });
      } catch (e) {
        console.error('Socket emit error in completeTicket:', e.message || e);
      }

      res.json(updated);
    } catch (error) {
      console.error('Error completing ticket:', error);
      res.status(500).json({ error: 'Error completing ticket' });
    }
  }

  // Get recent served tickets
  static async getRecentServed(req, res) {
    try {
      const tickets = await TicketModel.getRecentServedTickets(3);
      res.json(tickets);
    } catch (error) {
      console.error('Error getting recent served tickets:', error);
      res.status(500).json({ error: 'Error getting recent served tickets' });
    }
  }

  // Recall ticket
  static async recallTicket(req, res) {
    try {
      const { ticket_id, counter_id } = req.body;
      
      if (!ticket_id) {
        return res.status(400).json({ error: 'Ticket ID is required' });
      }

      const ticket = await TicketModel.getTicketById(ticket_id);
      if (!ticket) {
        return res.status(404).json({ error: 'Ticket not found' });
      }

      const updated = await TicketModel.updateTicketStatus(
        ticket_id,
        'serving',
        counter_id || ticket.counter_id
      );
      
      res.json(updated);
    } catch (error) {
      console.error('Error recalling ticket:', error);
      res.status(500).json({ error: 'Error recalling ticket' });
    }
  }

  // Skip ticket (make available to other counters as 'skipped')
  static async skipTicket(req, res) {
    try {
      const { ticket_id } = req.body;
      if (!ticket_id) return res.status(400).json({ error: 'Ticket ID is required' });

      const ticket = await TicketModel.getTicketById(ticket_id);
      if (!ticket) return res.status(404).json({ error: 'Ticket not found' });

      const updated = await TicketModel.skipTicket(ticket_id);

      try {
        const io = require('../server').io;
        io.to(`service-${updated.service_id}`).emit('ticket-skipped', updated);
        io.to('display-screens').emit('queue-updated', { type: 'ticket-skipped', ticket: updated });
        io.emit('ticket-available', { ticket_id: updated.id, service_id: updated.service_id });
      } catch (e) {
        console.error('Socket emit error in skipTicket:', e.message || e);
      }

      res.json(updated);
    } catch (error) {
      console.error('Error skipping ticket:', error);
      res.status(500).json({ error: 'Error skipping ticket' });
    }
  }

  // Pass ticket (return to waiting queue for any counter)
  static async passTicket(req, res) {
    try {
      const { ticket_id } = req.body;
      if (!ticket_id) return res.status(400).json({ error: 'Ticket ID is required' });

      const ticket = await TicketModel.getTicketById(ticket_id);
      if (!ticket) return res.status(404).json({ error: 'Ticket not found' });

      const updated = await TicketModel.passTicket(ticket_id);

      try {
        const io = require('../server').io;
        io.to(`service-${updated.service_id}`).emit('ticket-passed', updated);
        io.to('display-screens').emit('queue-updated', { type: 'ticket-passed', ticket: updated });
        io.emit('ticket-available', { ticket_id: updated.id, service_id: updated.service_id });
      } catch (e) {
        console.error('Socket emit error in passTicket:', e.message || e);
      }

      res.json(updated);
    } catch (error) {
      console.error('Error passing ticket:', error);
      res.status(500).json({ error: 'Error passing ticket' });
    }
  }
}

module.exports = TicketController;
