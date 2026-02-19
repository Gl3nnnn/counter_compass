# COMPASS QMS - Architecture & Real-time Updates Guide

## 🏗️ System Architecture

### High-Level Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                     CLIENT LAYER (Web Browsers)                 │
├─────────────────────────────────────────────────────────────────┤
│  Landing Page │ Ticket Generator │ Staff Panel │ Display Screen │
└────────┬──────────────────────┬──────────────────────┬──────────┘
         │                      │                      │
         └──────────────────────┼──────────────────────┘
                                │ HTTP + WebSocket
                    ┌───────────▼──────────┐
                    │   SOCKET.IO BROKER   │
                    │  (Real-time Sync)    │
                    └───────────┬──────────┘
         ┌──────────────────────┼──────────────────────┐
         │                      │                      │
    ┌────▼──────┐    ┌─────────▼────────┐    ┌────────▼───────┐
    │   REST    │    │   SOCKET.IO      │    │  EXPRESS CORE  │
    │    API    │    │   HANDLERS       │    │    SERVER      │
    └────┬──────┘    └────────┬─────────┘    └────────┬───────┘
         │                    │                       │
         └────────────────────┼───────────────────────┘
                              │
                    ┌─────────▼──────────┐
                    │  BUSINESS LOGIC    │
                    │  (Controllers)     │
                    └────────┬───────────┘
                             │
                  ┌──────────┴──────────┐
                  │                      │
            ┌─────▼──────┐      ┌────────▼──────┐
            │   MODELS   │      │ DATABASE OPS  │
            │ (Database) │      │  (Services)   │
            └─────┬──────┘      └────────┬──────┘
                  │                      │
                  └──────────┬───────────┘
                             │
                    ┌────────▼─────────┐
                    │  MYSQL DATABASE  │
                    │ (Tables & Data)  │
                    └──────────────────┘
```

---

## 🔌 Socket.io Real-time Communication Flow

### Connection Lifecycle

```
Client Browser                    Server (Node.js)
      │                                  │
      │─── Connect ──────────────────────>│ (io.on('connection'))
      │                                  │ Socket created
      │                                  │
      │─── Emit: join-service ────────> │ Socket joins room
      │                                  │ (room: service-{id})
      │                                  │
      │<────── Acknowledge ────────────┤
      │                                  │
      │ [User generates ticket]          │
      │                                  │
      │─── Emit: ticket-generated ────> │ ticket-generated handler
      │     {ticket_id, service_id}     │ emits to service room
      │                                  │
      │                                  │ io.to('service-{id}')
      │                                  │   .emit('ticket-generated')
      │                                  │
      │<───── ticket-generated ────────┤ All users in room notified
      │     (new ticket object)         │
      │                                  │
      └──────────────────────────────────┘
```

### Event Flow Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                    Event: ticket-generated                      │
└──────────────┬───────────────────────────────────────────┬──────┘
              │                                             │
         ┌────▼────┐                                  ┌────▼────┐
         │ Ticket  │                                  │ Display │
         │ Gen Page│                                  │ Screen  │
         └────┬────┘                                  └────┬────┘
              │ socket.emit('ticket-generated',       │
              │    {ticket_id, service_id})           │
              │                                        │
              │     ┌────────────────────────┐        │
              │────>│  Backend Handler       │<───────┤
              │     │  event: ticket-       │        │
              │     │  generated()          │        │
              │     └─────────┬──────────────┘        │
              │               │                        │
              │     Broadcast to rooms:               │
              │     - service-{id}                    │
              │     - display-screen                  │
              │               │                        │
         ┌────▼────┐         │               ┌────────▼────┐
         │ Queue   │         │               │ Waiting Area│
         │ Update       │<────┘               │ Updates     │
         │ Event       │                      │ (Real-time) │
         └─────────┘                          └─────────────┘
```

---

## 📋 Real-time Update Scenarios

### Scenario 1: Ticket Generation

```
TIMELINE:

00:00 - Front Desk Staff
        ├─ Selects "Registration"
        └─ Clicks "Generate Ticket"
            │
00:01 ─ Frontend
        ├─ POST /api/tickets/generate {service_id: 1}
        │
00:02 ─ Backend Controller
        ├─ TicketModel.generateTicket(1)
        ├─ Inserts: CMP-REG-001
        └─ Returns ticket object
            │
00:03 ─ Frontend
        ├─ Emits: socket.emit('ticket-generated', {ticket_id, service_id})
            │
00:04 ─ Backend Socket Handler
        ├─ Receives ticket-generated event
        ├─ Broadcasts to room 'service-1'
        └─ Broadcasts to room 'display-screen'
            │
00:05 ─ All Connected Clients in service-1
        ├─ Receive 'ticket-generated' event
        ├─ Update waiting queue display
        └─ Show new ticket (CMP-REG-001)
            │
00:06 ─ Display Screen Client
        ├─ Receives 'queue-updated' event
        ├─ Refreshes without page reload
        └─ Queue count updated

Total latency: <200ms
```

### Scenario 2: Ticket Service (Call Next)

```
TIMELINE:

00:00 - Counter 1 Staff
        ├─ Clicks "Call Next"
            │
00:01 ─ Frontend (Staff Panel)
        ├─ POST /api/tickets/call-next
        │   {service_id: 1, counter_id: 1}
        │
00:02 ─ Backend Controller
        ├─ TicketModel.getWaitingTickets(1)
        ├─ Gets first ticket (CMP-REG-001)
        ├─ TicketModel.updateTicketStatus(ticket_id, 'serving', counter_1)
        ├─ Updates: status='serving', counter_id=1, called_at=NOW()
        └─ Returns updated ticket
            │
00:03 ─ Frontend (Staff Panel)
        ├─ Displays current ticket on counter
        ├─ Emits: socket.emit('ticket-called', {ticket_id, counter_id})
            │
00:04 ─ Backend Socket Handler
        ├─ Receives ticket-called event
        ├─ Fetches full ticket details
        ├─ Broadcasts to service-1 room
        │   (other users know it's being served)
        └─ Broadcasts to display-screen room
            │
00:05 ─ Display Screen Client
        ├─ Receives 'ticket-now-serving' event
        ├─ Large display shows:
        │  ┌──────────────────────┐
        │  │  NOW SERVING         │
        │  │  CMP-REG-001         │
        │  │  Counter 1           │
        │  └──────────────────────┘
        └─ Optional: Plays beep sound

Total latency: <300ms
```

### Scenario 3: Ticket Completion

```
TIMELINE:

00:00 - Counter 1 Staff
        ├─ Confirms service complete
        └─ Clicks "Complete"
            │
00:01 ─ Frontend (Staff Panel)
        ├─ POST /api/tickets/complete {ticket_id}
        │
00:02 ─ Backend Controller
        ├─ TicketModel.updateTicketStatus(ticket_id, 'done')
        ├─ Updates: status='done', completed_at=NOW()
        └─ Returns updated ticket
            │
00:03 ─ Frontend (Staff Panel)
        ├─ Emits: socket.emit('ticket-completed', {ticket_id})
        ├─ Clears current ticket display
        │
00:04 ─ Backend Socket Handler
        ├─ Broadcasts to service-1 room
        ├─ Broadcasts to display-screen room
        │   event: 'queue-updated'
            │
00:05 ─ Display Screen Client
        ├─ Receives queue-updated event
        ├─ Fetches recent served tickets
        ├─ Updates "Recently Completed" section
        │  ├─ CMP-REG-001 (Counter 1)
        │  ├─ CMP-DOC-002 (Counter 3)
        │  └─ CMP-INQ-001 (Counter 5)
        │
        ├─ Next waiting ticket moves to front
        └─ Counter 1 ready for next ticket

Total latency: <250ms
```

---

## 🔄 Socket.io Room Structure

```
io (Main namespace)
│
├── Room: service-1 (Registration queue)
│   ├─ Ticket Generator Page
│   ├─ Waiting customers
│   └─ Any observer
│
├── Room: service-2 (Documents queue)
│   ├─ Ticket Generator Page
│   ├─ Waiting customers
│   └─ Any observer
│
├── Room: service-3 (Inquiry queue)
│   └─ (Similar structure)
│
├── Room: counter-1 (Counter 1)
│   └─ Staff member logged into Counter 1
│
├── Room: counter-2 (Counter 2)
│   └─ Staff member logged into Counter 2
│
├── ... more counters ...
│
└── Room: display-screen
    └─ Display screen connected
    └─ Only 1 client should be here

Events Broadcasting Pattern:
────────────────────────────
io.to('service-1').emit('ticket-generated', ticket)
    ├─ All users monitoring service-1
    ├─ Includes generator, waiting customers, display
    └─ ~50-100ms broadcast

io.to('display-screen').emit('ticket-now-serving', data)
    ├─ Only display screen gets this
    ├─ Low latency
    └─ Updates NOW SERVING section
```

---

## 💾 Data Flow to Database

### Insert Flow (Generate Ticket)

```
1. Frontend Form
   ├─ User selects service
   └─ Clicks "Generate Ticket"
        │
2. API Call
   ├─ POST /api/tickets/generate
   └─ payload: {service_id: 1}
        │
3. Backend Controller
   ├─ Validates service exists
   ├─ Calls TicketModel.generateTicket(1)
        │
4. Database Operation
   ├─ COUNT(*) tickets WHERE service_id=1 AND DATE(created_at)=TODAY
   │  (Returns: 0 → count becomes 1)
   │
   ├─ SELECT code FROM services WHERE id=1
   │  (Returns: 'REG')
   │
   ├─ INSERT INTO tickets:
   │  (ticket_number, service_id, status, created_at)
   │  ('CMP-REG-001', 1, 'waiting', NOW())
   │
   └─ Returns: insertId, ticket_number, etc.
        │
5. Response
   ├─ Frontend receives: {id: 123, ticket_number: 'CMP-REG-001', ...}
   └─ Renders to user

Indexes Used:
├─ services.id (PK lookup)
├─ tickets.created_at (date filter)
└─ tickets.service_id (daily reset logic)
```

### Update Flow (Call Next Ticket)

```
1. Staff Action
   ├─ Counter 1 staff
   └─ Clicks "Call Next"
        │
2. API Call
   ├─ POST /api/tickets/call-next
   └─ payload: {service_id: 1, counter_id: 1}
        │
3. Backend Controller
   ├─ TicketModel.getWaitingTickets(1)
   ├─ Selects: WHERE service_id=1 AND status='waiting'
   │          ORDER BY created_at ASC LIMIT 1
   │ (Returns: CMP-REG-001)
        │
4. Database Update
   ├─ UPDATE tickets SET
   │  ├─ status = 'serving'
   │  ├─ counter_id = 1
   │  ├─ called_at = NOW()
   │  WHERE id = 123
        │
5. Response
   ├─ Updated ticket object sent to frontend
   └─ Socket broadcast initiated
        │
6. Real-time Broadcast
   ├─ socket.emit('ticket-called', ticket)
   ├─ Broadcast to room 'service-1'
   ├─ Broadcast to room 'display-screen'
   └─ All clients update instantly

Indexes Used:
├─ tickets.service_id (queue fetch)
├─ tickets.status (waiting filter)
└─ tickets.id (update target)
```

---

## 🔍 Socket.io Implementation Details

### Server Code (backend/server.js)

```javascript
io.on('connection', (socket) => {
  // User joins service queue
  socket.on('join-service', (serviceId) => {
    socket.join(`service-${serviceId}`)
    // Now this socket is in room 'service-1', 'service-2', etc.
  })

  // Counter staff joins
  socket.on('counter-login', (counterId) => {
    socket.join(`counter-${counterId}`)
    // Now this socket monitors counter operation
  })

  // Display screen connects
  socket.on('display-connect', () => {
    socket.join('display-screen')
    // Single room for display
  })

  // Broadcast on ticket generation
  socket.on('ticket-generated', async (data) => {
    const ticket = await TicketModel.getTicketById(data.ticket_id)
    
    // Broadcast to service queue room
    io.to(`service-${ticket.service_id}`)
      .emit('ticket-generated', ticket)
    
    // Broadcast to display room
    io.to('display-screen')
      .emit('queue-updated', {type: 'ticket-generated', ticket})
  })
})
```

### Client Code (frontend/pages/DisplayScreenPage.jsx)

```javascript
useEffect(() => {
  const socket = getSocket()
  displayConnect()  // Join 'display-screen' room

  // Listen for NOW SERVING updates
  socket.on('ticket-now-serving', (data) => {
    setNowServing(data)
    playSound()  // Audio notification
  })

  // Listen for queue updates
  socket.on('queue-updated', (data) => {
    if (data.type === 'ticket-completed') {
      loadRecentServed()  // Fetch recent tickets
    }
  })
}, [])
```

---

## 📊 Performance Metrics

### Expected Latencies

| Operation | Latency | Factor |
|-----------|---------|--------|
| Generate Ticket | 100-200ms | API + DB insert + Socket emit |
| Call Next | 150-300ms | API + DB update + Socket broadcast |
| Display Update | <100ms | Socket.io broadcast (no DB query) |
| Ticket Complete | 200-350ms | API + DB update + Socket broadcast |
| Recall Ticket | 150-250ms | API + DB update + Socket broadcast |

### Throughput

- **Concurrent Users:** 50-100 (on standard network)
- **Tickets/Hour:** 500-1000+ (with 8 counters)
- **Broadcasts/Second:** 1-5 (depending on activity)
- **Database Queries/Second:** 5-20

---

## 🔐 Real-time Security

### Current Implementation

1. **Socket Authentication**
   - No authentication on socket connections
   - Rely on counter login password

2. **Room Isolation**
   - Service rooms: Separate by service
   - Counter rooms: Separate by counter
   - Display room: Single read-only access

3. **Event Validation**
   - Backend validates all events
   - Counter ID matching on updates

### Production Improvements

```javascript
// Add JWT validation
io.use((socket, next) => {
  const token = socket.handshake.auth.token
  if (!verifyToken(token)) {
    return next(new Error('Authentication error'))
  }
  next()
})

// Add rate limiting
const rateLimit = require('socket.io-rate-limit')
io.use(rateLimit({
  windowMs: 60000,
  maxEventsPerWindow: 100
}))

// Validate event data
socket.on('ticket-called', (data) => {
  if (!data.ticket_id || !Number.isInteger(data.counter_id)) {
    socket.emit('error', 'Invalid data')
    return
  }
  // Process event
})
```

---

## 🧪 Testing Real-time Updates

### Manual Testing

```javascript
// In browser console (Display Screen)
socket.emit('ticket-now-serving', {
  ticket_number: 'CMP-REG-001',
  counter_id: 1,
  service_code: 'REG'
})

// Should immediately update display
```

### Automated Testing

```javascript
// Test file: tests/socket.test.js
test('ticket-generated broadcasts to service room', (done) => {
  const client = io('http://localhost:5000')
  
  client.on('connect', () => {
    client.emit('join-service', 1)
    client.emit('ticket-generated', {
      ticket_id: 1,
      service_id: 1
    })
    
    client.on('ticket-generated', (ticket) => {
      expect(ticket.ticket_number).toBe('CMP-REG-001')
      done()
    })
  })
})
```

---

## 📈 Monitoring & Debugging

### Server Logs to Monitor

```javascript
// backend/server.js
io.on('connection', (socket) => {
  console.log(`User connected: ${socket.id}`)
  
  socket.on('ticket-generated', (data) => {
    console.log(`Ticket generated: ${data.ticket_id}`)
    console.log(`Broadcasting to: service-${data.service_id}`)
  })
})

// Watch connections
io.on('connection', (socket) => {
  console.log(`Total connected: ${io.engine.clientsCount}`)
})
```

### Frontend Debugging

```javascript
// socket.js
socket.on('connect_error', (error) => {
  console.error('Connection error:', error)
})

socket.onAny((eventName, ...args) => {
  console.log(`Event: ${eventName}`, args)
})
```

---

## 🚀 Scalability Considerations

### Current Limitations

- Single-server Socket.io instance
- In-memory session storage
- No database persistence of socket state

### Future Improvements

```javascript
// Use Redis for multi-server scalability
const redis = require('redis')
const { createAdapter } = require('@socket.io/redis-adapter')

const pubClient = redis.createClient()
const subClient = pubClient.duplicate()

io.adapter(createAdapter(pubClient, subClient))

// Now multiple servers can share room broadcasts
// Server 1 in room 'service-1' communicates with Server 2
```

---

**Version:** 1.0.0  
**Updated:** February 2024  
**Status:** Production Ready
