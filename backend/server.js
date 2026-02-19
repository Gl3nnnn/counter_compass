const express = require('express');
const cors = require('cors');
const http = require('http');
const socketIO = require('socket.io');
const bodyParser = require('body-parser');
require('dotenv').config();

const apiRoutes = require('./routes/api');
const authRoutes = require('./routes/auth');
const TicketModel = require('./models/TicketModel');
const { ServiceModel, CounterModel } = require('./models/ServiceModel');

const app = express();
const server = http.createServer(app);
const io = socketIO(server, {
  cors: {
    origin: true,
    methods: ['GET', 'POST']
  }
});

const ActivityLogModel = require('./models/ActivityLogModel');
const jwt = require('jsonwebtoken');
const JWT_SECRET = process.env.JWT_SECRET || 'change_this_in_prod';

const PORT = process.env.PORT || 5000;

// Basic environment checks
const requiredEnvs = ['DB_HOST', 'DB_USER', 'DB_NAME'];
requiredEnvs.forEach((k) => {
  if (!process.env[k]) {
    console.warn(`Warning: ${k} is not set — using default or local settings.`);
  }
});

// Middleware
app.use(cors({ origin: process.env.CORS_ALLOWED ? process.env.CORS_ALLOWED.split(',') : true }));
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Auth routes
app.use('/api/auth', authRoutes);

// API Routes
app.use('/api', apiRoutes);

// User management
const usersRoutes = require('./routes/users');
app.use('/api/users', usersRoutes);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'Server running', timestamp: new Date() });
});

// Socket.io Connection
io.on('connection', (socket) => {
  console.log(`User connected: ${socket.id}`);

  // Try to resolve user from socket auth token
  try {
    const token = socket.handshake.auth && socket.handshake.auth.token;
    if (token) {
      const decoded = jwt.verify(token, JWT_SECRET);
      socket.user = decoded;
      console.log(`Socket ${socket.id} authenticated as user ${decoded.username}`);
    }
  } catch (e) {
    // ignore invalid token
  }

  // User joins a service queue
  socket.on('join-service', (serviceId) => {
    socket.join(`service-${serviceId}`);
    console.log(`Socket ${socket.id} joined service ${serviceId}`);
  });

  // Counter staff joins
  socket.on('counter-login', (counterId) => {
    socket.join(`counter-${counterId}`);
    console.log(`Counter ${counterId} logged in (${socket.id})`);
  });

  // Display screen connection
  socket.on('display-connect', () => {
    socket.join('display-screens');
    console.log(`Display screen connected (${socket.id})`);
  });

  // Ticket generated
  socket.on('ticket-generated', async (data) => {
    try {
      const { ticket_id, service_id } = data;
      const ticket = await TicketModel.getTicketById(ticket_id);
      
      // Broadcast to service waiting area
      io.to(`service-${service_id}`).emit('ticket-generated', ticket);
      
      // Broadcast to display screens
      io.to('display-screens').emit('queue-updated', {
        type: 'ticket-generated',
        ticket
      });
    } catch (error) {
      console.error('Error in ticket-generated event:', error);
    }
  });

  // Ticket called
  socket.on('ticket-called', async (data) => {
    try {
      const { ticket_id, counter_id } = data;
      const ticket = await TicketModel.getTicketById(ticket_id);
      
      // Notify all users in service
      io.to(`service-${ticket.service_id}`).emit('ticket-called', ticket);

      // Broadcast to display screens (global) and to specific service zone rooms
      const payload = {
        id: ticket.id,
        ticket_number: ticket.ticket_number,
        counter_id: counter_id,
        service_id: ticket.service_id,
        code: ticket.code,
        name: ticket.name,
        priority: ticket.priority,
        called_at: ticket.called_at || new Date(),
        status: 'serving'
      };

      io.to('display-screens').emit('ticket-now-serving', payload);
      io.to(`display-zone-service-${ticket.service_id}`).emit('ticket-now-serving', payload);

      // Optional: log activity using provided user_id or authenticated socket user
      try {
        const userId = data.user_id || (socket.user && socket.user.id) || null;
        if (userId) {
          await ActivityLogModel.logActivity(userId, 'call_ticket', { ticket_id, counter_id });
        }
      } catch (e) {
        console.error('Activity log error:', e);
      }
    } catch (error) {
      console.error('Error in ticket-called event:', error);
    }
  });

  // Ticket completed
  socket.on('ticket-completed', async (data) => {
    try {
      const { ticket_id } = data;
      const ticket = await TicketModel.getTicketById(ticket_id);
      
      // Notify all users
      io.to(`service-${ticket.service_id}`).emit('ticket-completed', ticket);
      
      // Update display
      // Update display screens with completed ticket
      io.to('display-screens').emit('queue-updated', {
        type: 'ticket-completed',
        ticket
      });

      // Optional: log activity if provided
      try {
        if (data.user_id) {
          await ActivityLogModel.logActivity(data.user_id, 'complete_ticket', { ticket_id });
        }
      } catch (e) {
        console.error('Activity log error:', e);
      }
    } catch (error) {
      console.error('Error in ticket-completed event:', error);
    }
  });

  // Ticket skipped
  socket.on('ticket-skipped', async (data) => {
    try {
      const { ticket_id } = data;
      const ticket = await TicketModel.getTicketById(ticket_id);
      
      io.to(`service-${ticket.service_id}`).emit('ticket-skipped', ticket);
    } catch (error) {
      console.error('Error in ticket-skipped event:', error);
    }
  });

  // Ticket recalled
  socket.on('ticket-recalled', async (data) => {
    try {
      const { ticket_id } = data;
      const ticket = await TicketModel.getTicketById(ticket_id);
      
      io.to(`service-${ticket.service_id}`).emit('ticket-recalled', ticket);
      
      io.to('display-screens').emit('ticket-now-serving', {
        ticket_number: ticket.ticket_number,
        counter_id: ticket.counter_id,
        service_code: ticket.code,
        priority: ticket.priority,
        called_at: new Date(),
        service_id: ticket.service_id
      });
    } catch (error) {
      console.error('Error in ticket-recalled event:', error);
    }
  });

  // Get display data
  socket.on('get-display-data', async () => {
    try {
      const recent = await TicketModel.getRecentServedTickets(3);
      socket.emit('display-data', { recent_served: recent });
    } catch (error) {
      console.error('Error getting display data:', error);
    }
  });

  // Display screen registration
  socket.on('display-screen-register', (data) => {
    const { screen_code, screen_id, screen_zone } = data;
    socket.join(`display-${screen_code}`);
    socket.join('display-screens');
    // Join zone room if provided
    if (screen_zone) {
      // if numeric, treat as service id
      if (/^\d+$/.test(String(screen_zone))) {
        socket.join(`display-zone-service-${screen_zone}`);
      } else {
        socket.join(`display-zone-${screen_zone}`);
      }
    }
    console.log(`Display screen ${screen_code} registered (${socket.id}) zone=${screen_zone || 'main'}`);
  });

  // Broadcast announcements to all display screens
  socket.on('announcement-broadcast', (announcement) => {
    io.to('display-screens').emit('new-announcement', announcement);
    console.log(`Announcement broadcast:`, announcement.message);
  });

  // Broadcast to specific display screen
  socket.on('screen-message', (data) => {
    const { screen_code, message } = data;
    io.to(`display-${screen_code}`).emit('screen-update', message);
  });

  // Disconnect
  socket.on('disconnect', () => {
    console.log(`User disconnected: ${socket.id}`);
  });
});

// Start Server
server.listen(PORT, () => {
  console.log(`✅ COMPASS QMS Backend running on port ${PORT}`);
  console.log(`🔌 Socket.io ready for connections`);
  console.log(`📊 API available at http://localhost:${PORT}/api`);
  console.log(`❤️  Health check: http://localhost:${PORT}/health`);
});

module.exports = { app, io };
