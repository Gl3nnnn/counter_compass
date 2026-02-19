# COMPASS QMS - API Documentation

## 📡 API Overview

**Base URL:** `http://localhost:5000/api`  
**Content-Type:** `application/json`  
**Response Format:** JSON  

---

## 🎫 Ticket Endpoints

### Generate Ticket
**Endpoint:** `POST /api/tickets/generate`

Generate a new ticket for a specific service.

**Request:**
```json
{
  "service_id": 1
}
```

**Response (201 Created):**
```json
{
  "id": 123,
  "ticket_number": "CMP-REG-001",
  "service_id": 1,
  "counter_id": null,
  "status": "waiting",
  "created_at": "2024-02-12T10:30:45.000Z"
}
```

**Error Response (400):**
```json
{
  "error": "Service ID is required"
}
```

**Error Response (404):**
```json
{
  "error": "Service not found"
}
```

**Notes:**
- Automatically increments ticket number daily per service
- Status starts as "waiting"
- Emits Socket.io event: `ticket-generated`

---

### Get Ticket Details
**Endpoint:** `GET /api/tickets/:ticket_id`

Retrieve details of a specific ticket.

**Parameters:**
- `ticket_id` (URL) - Integer ticket ID

**Response (200):**
```json
{
  "id": 123,
  "ticket_number": "CMP-REG-001",
  "service_id": 1,
  "code": "REG",
  "name": "Registration",
  "counter_id": null,
  "status": "waiting",
  "created_at": "2024-02-12T10:30:45.000Z",
  "called_at": null,
  "completed_at": null
}
```

**Error Response (404):**
```json
{
  "error": "Ticket not found"
}
```

---

### Call Next Ticket
**Endpoint:** `POST /api/tickets/call-next`

Get next waiting ticket and mark as "serving".

**Request:**
```json
{
  "service_id": 1,
  "counter_id": 1
}
```

**Response (200):**
```json
{
  "id": 123,
  "ticket_number": "CMP-REG-001",
  "service_id": 1,
  "counter_id": 1,
  "status": "serving",
  "created_at": "2024-02-12T10:30:45.000Z",
  "called_at": "2024-02-12T10:32:10.000Z",
  "completed_at": null
}
```

**Empty Queue Response:**
```json
{
  "message": "No tickets waiting",
  "ticket": null
}
```

**Emits Socket.io Event:**
```javascript
// To room: service-1
io.to('service-1').emit('ticket-called', ticket)

// To room: display-screen
io.to('display-screen').emit('ticket-now-serving', {
  ticket_number: "CMP-REG-001",
  counter_id: 1,
  service_code: "REG"
})
```

---

### Complete Ticket
**Endpoint:** `POST /api/tickets/complete`

Mark ticket as "done" after service completion.

**Request:**
```json
{
  "ticket_id": 123
}
```

**Response (200):**
```json
{
  "id": 123,
  "ticket_number": "CMP-REG-001",
  "status": "done",
  "completed_at": "2024-02-12T10:35:20.000Z"
}
```

**Emits Socket.io Event:**
```javascript
io.to('service-1').emit('ticket-completed', ticket)
io.to('display-screen').emit('queue-updated', {
  type: 'ticket-completed',
  ticket
})
```

---

### Skip Ticket
**Endpoint:** `POST /api/tickets/skip`

Mark ticket as "skipped".

**Request:**
```json
{
  "ticket_id": 123
}
```

**Response (200):**
```json
{
  "id": 123,
  "ticket_number": "CMP-REG-001",
  "status": "skipped"
}
```

---

### Recall Ticket
**Endpoint:** `POST /api/tickets/recall`

Mark previously served ticket back to "serving" (recall to counter).

**Request:**
```json
{
  "ticket_id": 123,
  "counter_id": 1
}
```

**Response (200):**
```json
{
  "id": 123,
  "ticket_number": "CMP-REG-001",
  "status": "serving",
  "counter_id": 1,
  "called_at": "2024-02-12T10:36:45.000Z"
}
```

---

### Get Recent Served Tickets
**Endpoint:** `GET /api/tickets/recent/served`

Get last 3 completed tickets today.

**Response (200):**
```json
[
  {
    "id": 121,
    "ticket_number": "CMP-REG-003",
    "status": "done",
    "counter_id": 2,
    "counter_name": "Counter 2",
    "service_id": 1,
    "code": "REG",
    "name": "Registration",
    "completed_at": "2024-02-12T10:35:20.000Z"
  },
  {
    "id": 120,
    "ticket_number": "CMP-DOC-001",
    "status": "done",
    "counter_id": 3,
    "counter_name": "Counter 3",
    "service_id": 2,
    "code": "DOC",
    "name": "Documents",
    "completed_at": "2024-02-12T10:34:10.000Z"
  },
  {
    "id": 119,
    "ticket_number": "CMP-REG-002",
    "status": "done",
    "counter_id": 1,
    "counter_name": "Counter 1",
    "service_id": 1,
    "code": "REG",
    "name": "Registration",
    "completed_at": "2024-02-12T10:32:50.000Z"
  }
]
```

---

## 🏢 Service Endpoints

### Get All Services
**Endpoint:** `GET /api/services`

List all available services.

**Response (200):**
```json
[
  {
    "id": 1,
    "name": "Registration",
    "code": "REG",
    "created_at": "2024-02-01T00:00:00.000Z"
  },
  {
    "id": 2,
    "name": "Documents",
    "code": "DOC",
    "created_at": "2024-02-01T00:00:00.000Z"
  },
  {
    "id": 3,
    "name": "Inquiry",
    "code": "INQ",
    "created_at": "2024-02-01T00:00:00.000Z"
  }
]
```

---

### Get Queue Status
**Endpoint:** `GET /api/services/:service_id/queue`

Get current queue status for a service.

**Parameters:**
- `service_id` (URL) - Integer service ID

**Response (200):**
```json
{
  "service": {
    "id": 1,
    "name": "Registration",
    "code": "REG"
  },
  "stats": {
    "waiting": 5,
    "serving": 2,
    "done": 18,
    "skipped": 1
  },
  "waiting_tickets": [
    {
      "id": 124,
      "ticket_number": "CMP-REG-005",
      "status": "waiting",
      "created_at": "2024-02-12T10:45:30.000Z"
    },
    {
      "id": 125,
      "ticket_number": "CMP-REG-006",
      "status": "waiting",
      "created_at": "2024-02-12T10:46:15.000Z"
    }
  ]
}
```

---

## 🎪 Counter Endpoints

### Get All Counters
**Endpoint:** `GET /api/counters`

List all available counters with their assigned services.

**Response (200):**
```json
[
  {
    "id": 1,
    "name": "Counter 1"
  },
  {
    "id": 2,
    "name": "Counter 2"
  },
  {
    "id": 3,
    "name": "Counter 3"
  },
  {
    "id": 4,
    "name": "Counter 4"
  },
  {
    "id": 5,
    "name": "Counter 5"
  },
  {
    "id": 6,
    "name": "Counter 6"
  },
  {
    "id": 7,
    "name": "Counter 7"
  },
  {
    "id": 8,
    "name": "Counter 8"
  }
]
```

---

### Get Counter Details
**Endpoint:** `GET /api/counters/:counter_id`

Get details of a specific counter.

**Parameters:**
- `counter_id` (URL) - Integer counter ID

**Response (200):**
```json
{
  "id": 1,
  "name": "Counter 1",
  "service_id": 1,
  "code": "REG",
  "service_name": "Registration"
}
```

---

### Get Counters by Service
**Endpoint:** `GET /api/counters/service/:service_id`

Get all counters for a specific service.

**Parameters:**
- `service_id` (URL) - Integer service ID

**Response (200):**
```json
[
  {
    "id": 1,
    "name": "Counter 1",
    "service_id": 1
  },
  {
    "id": 2,
    "name": "Counter 2",
    "service_id": 1
  }
]
```

---

## ❤️ Health & Status

### Health Check
**Endpoint:** `GET /health`

Check if backend server is running.

**Response (200):**
```json
{
  "status": "Server running",
  "timestamp": "2024-02-12T11:00:00.000Z"
}
```

---

## 🔄 Socket.io Real-time Events

### Client → Server Events

#### join-service
Join a service queue room.

```javascript
socket.emit('join-service', serviceId)
// Example:
socket.emit('join-service', 1)
```

#### counter-login
Staff member logs into a counter.

```javascript
socket.emit('counter-login', counterId)
// Example:
socket.emit('counter-login', 1)
```

#### display-connect
Display screen connects to system.

```javascript
socket.emit('display-connect')
```

#### ticket-generated
Ticket was just generated.

```javascript
socket.emit('ticket-generated', {
  ticket_id: 123,
  service_id: 1
})
```

#### ticket-called
Ticket is now being served.

```javascript
socket.emit('ticket-called', {
  ticket_id: 123,
  counter_id: 1
})
```

#### ticket-completed
Ticket service completed.

```javascript
socket.emit('ticket-completed', {
  ticket_id: 123
})
```

#### ticket-skipped
Ticket was skipped.

```javascript
socket.emit('ticket-skipped', {
  ticket_id: 123
})
```

#### ticket-recalled
Ticket was recalled to counter.

```javascript
socket.emit('ticket-recalled', {
  ticket_id: 123
})
```

#### get-display-data
Request display screen data.

```javascript
socket.emit('get-display-data')
```

### Server → Client Events

#### ticket-generated
New ticket available in queue.

```javascript
socket.on('ticket-generated', (ticket) => {
  // {id, ticket_number, service_id, status, created_at}
})
```

#### ticket-called
Ticket is now being served.

```javascript
socket.on('ticket-called', (ticket) => {
  // {id, ticket_number, counter_id, status, called_at}
})
```

#### ticket-completed
Service completed for ticket.

```javascript
socket.on('ticket-completed', (ticket) => {
  // {id, ticket_number, status, completed_at}
})
```

#### ticket-skipped
Ticket was skipped.

```javascript
socket.on('ticket-skipped', (ticket) => {
  // {id, ticket_number, status}
})
```

#### ticket-recalled
Ticket recalled to counter.

```javascript
socket.on('ticket-recalled', (ticket) => {
  // {id, ticket_number, counter_id, status}
})
```

#### ticket-now-serving
Display screen - now serving ticket.

```javascript
socket.on('ticket-now-serving', (data) => {
  // {ticket_number: "CMP-REG-001", counter_id: 1, service_code: "REG"}
})
```

#### queue-updated
Queue status changed.

```javascript
socket.on('queue-updated', (data) => {
  // {type: 'ticket-generated'|'ticket-completed', ticket}
})
```

#### display-data
Response to get-display-data request.

```javascript
socket.on('display-data', (data) => {
  // {recent_served: [...]}
})
```

---

## 🔐 Error Handling

### Standard Error Response

All errors return HTTP error code with JSON:

```json
{
  "error": "Description of what went wrong"
}
```

### Common HTTP Status Codes

| Code | Meaning | Example |
|------|---------|---------|
| 200 | Success | Ticket retrieved |
| 201 | Created | Ticket generated |
| 400 | Bad Request | Missing required field |
| 404 | Not Found | Service/Counter not found |
| 500 | Server Error | Database connection failed |

---

## 📊 Data Models

### Ticket Model

```typescript
interface Ticket {
  id: number
  ticket_number: string // e.g., "CMP-REG-001"
  service_id: number
  counter_id: number | null
  status: 'waiting' | 'serving' | 'done' | 'skipped'
  created_at: datetime
  called_at: datetime | null
  completed_at: datetime | null
  // Optional fields depending on endpoint:
  code?: string
  name?: string
}
```

### Service Model

```typescript
interface Service {
  id: number
  name: string
  code: string // REG, DOC, INQ
  created_at: datetime
}
```

### Counter Model

```typescript
interface Counter {
  id: number
  name: string
  service_id: number
  // Optional fields:
  code?: string
  service_name?: string
}
```

---

## 🧪 Example API Calls

### Using curl

```bash
# Get all services
curl http://localhost:5000/api/services

# Generate ticket
curl -X POST http://localhost:5000/api/tickets/generate \
  -H "Content-Type: application/json" \
  -d '{"service_id": 1}'

# Get queue status
curl http://localhost:5000/api/services/1/queue

# Call next ticket
curl -X POST http://localhost:5000/api/tickets/call-next \
  -H "Content-Type: application/json" \
  -d '{"service_id": 1, "counter_id": 1}'

# Complete ticket
curl -X POST http://localhost:5000/api/tickets/complete \
  -H "Content-Type: application/json" \
  -d '{"ticket_id": 123}'

# Health check
curl http://localhost:5000/health
```

### Using JavaScript/Fetch

```javascript
// Generate ticket
const response = await fetch('http://localhost:5000/api/tickets/generate', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({service_id: 1})
})

const ticket = await response.json()
console.log(`Ticket: ${ticket.ticket_number}`)

// Get all services
const services = await fetch('http://localhost:5000/api/services')
  .then(r => r.json())

// Call next
const result = await fetch('http://localhost:5000/api/tickets/call-next', {
  method: 'POST',
  headers: {'Content-Type': 'application/json'},
  body: JSON.stringify({service_id: 1, counter_id: 1})
})
```

---

## 📈 Rate Limiting

Currently no rate limiting is enforced. For production:

- Recommended: 100 requests/minute per IP
- Per endpoint: 10 requests/minute for ticket generation
- Socket.io: 50 events/minute per connection

---

## 🔄 API Versioning

Current version: **v1**

Future versions should be indicated:
- v1: `GET /api/v1/tickets/...`
- v2: `GET /api/v2/tickets/...`

---

## 📝 Changelog

### Version 1.0.0
- Initial release
- Ticket generation, calling, completion endpoints
- Service and counter management
- Socket.io real-time events
- Queue status monitoring

---

**API Version:** 1.0.0  
**Last Updated:** February 2024  
**Status:** Production Ready
