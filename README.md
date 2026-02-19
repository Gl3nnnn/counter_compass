# COMPASS Queue Management System (CQMS)

A real-time, distributed queue management system for COMPASS Maritime Training Center. Handles walk-in inquiries, registrations, and document processing with independent numbering for each service type.

## 🎯 System Overview

**System Name:** COMPASS Queue Management System (CQMS)  
**Version:** 1.0.0  
**Organization:** COMPASS Maritime Training Center

### Core Features

- 🎫 **Ticket Generation**: Real-time ticket creation with service-specific numbering
- 👥 **Staff Panel**: Counter-based operations with login authentication
- 📺 **Display Screen**: Large, clear display for waiting area
- 🔄 **Real-time Synchronization**: WebSocket-based updates via Socket.io
- 📊 **Daily Reset**: Automatic ticket numbering reset each day
- 🎨 **Maritime Theme**: Professional blue & white design
- 🖼️ **Logo Integration**: COMPASS logo (2.png) on all interfaces

### Service Categories

| Code | Service | Counters |
|------|---------|----------|
| REG | Registration | 2 |
| DOC | Documents | 2 |
| INQ | Inquiry | 2 |

## 📋 Stack

### Backend
- **Framework:** Node.js + Express.js
- **Database:** MySQL 8.0+
- **Real-time:** Socket.io
- **Port:** 5000

### Frontend
- **Framework:** React 18
- **Build Tool:** Vite
- **Routing:** React Router DOM
- **Real-time:** Socket.io Client
- **Port:** 5173

### Database
- **Engine:** MySQL
- **Tables:** services, counters, tickets
- **Charset:** utf8mb4 (Unicode support)

## 📁 Project Structure

```
counter/
├── backend/
│   ├── config/
│   │   └── database.js          # MySQL connection pool
│   ├── controllers/
│   │   └── TicketController.js  # Business logic
│   ├── middleware/              # Express middleware
│   ├── models/
│   │   ├── TicketModel.js       # Ticket operations
│   │   └── ServiceModel.js      # Service & counter operations
│   ├── routes/
│   │   └── api.js               # API endpoints
│   ├── server.js                # Main server file
│   ├── package.json
│   ├── .env.example
│   └── node_modules/
│
├── frontend/
│   ├── src/
│   │   ├── pages/
│   │   │   ├── TicketGeneratorPage.jsx    # Ticket generation
│   │   │   ├── StaffPanelPage.jsx         # Counter operations
│   │   │   └── DisplayScreenPage.jsx      # Waiting area display
│   │   ├── components/
│   │   │   └── Logo.jsx                   # Logo component
│   │   ├── services/
│   │   │   ├── apiService.js              # API calls
│   │   │   └── socketService.js           # Socket.io integration
│   │   ├── styles/
│   │   │   ├── global.css                 # Global styles
│   │   │   ├── TicketGenerator.css
│   │   │   ├── StaffPanel.css
│   │   │   └── DisplayScreen.css
│   │   ├── App.jsx                        # Main component
│   │   └── main.jsx                       # Entry point
│   ├── index.html
│   ├── vite.config.js
│   ├── package.json
│   ├── .env.example
│   ├── public/
│   │   └── 2.png                          # COMPASS logo
│   └── node_modules/
│
├── database/
│   └── schema.sql                         # MySQL schema
│
├── .gitignore
├── README.md                              # This file
└── SETUP.md                               # Setup instructions
```

## 🗄️ Database Schema

### services
```sql
id (INT, PK)
name (VARCHAR 100)
code (VARCHAR 10, UNIQUE)
created_at (TIMESTAMP)
```

### counters
```sql
id (INT, PK)
name (VARCHAR 100)
service_id (INT, FK)
created_at (TIMESTAMP)
```

### tickets
```sql
id (INT, PK)
ticket_number (VARCHAR 20)
service_id (INT, FK)
counter_id (INT, FK, NULL)
status (ENUM: waiting, serving, done, skipped)
created_at (TIMESTAMP)
called_at (TIMESTAMP, NULL)
completed_at (TIMESTAMP, NULL)
```

## 🚀 Quick Start

### Prerequisites
- Node.js 16+ (includes npm)
- MySQL Server 8.0+
- Git (optional)

### Installation Steps

1. **Navigate to project directory**
   ```bash
   cd c:\xampp2\htdocs\counter
   ```

2. **Setup Database**
   ```bash
   # Open MySQL command line
   mysql -u root -p
   
   # Run the schema
   source database/schema.sql
   ```

3. **Install Backend Dependencies**
   ```bash
   cd backend
   npm install
   cp .env.example .env
   ```

4. **Install Frontend Dependencies**
   ```bash
   cd ../frontend
   npm install
   cp .env.example .env
   ```

5. **Start Backend Server**
   ```bash
   cd backend
   npm start
   # Or for development with auto-reload:
   npm run dev
   ```

6. **Start Frontend Development Server** (in another terminal)
   ```bash
   cd frontend
   npm run dev
   ```

## 🌐 Access Points

Once running, access the system via these URLs:

| Interface | URL | Purpose |
|-----------|-----|---------|
| Landing Page | http://localhost:5173 | Navigate to all modules |
| Ticket Generator | http://localhost:5173/ticket-generator | Issue new tickets |
| Staff Panel | http://localhost:5173/staff-panel | Counter operations |
| Display Screen | http://localhost:5173/display | Waiting area display |
| API Health | http://localhost:5000/health | Backend status |

## 🔌 API Endpoints

### Tickets
- `POST /api/tickets/generate` - Generate new ticket
- `GET /api/tickets/:ticket_id` - Get ticket details
- `POST /api/tickets/call-next` - Call next ticket
- `POST /api/tickets/complete` - Mark ticket as complete
- `POST /api/tickets/skip` - Skip ticket
- `POST /api/tickets/recall` - Recall ticket
- `GET /api/tickets/recent/served` - Get recently served tickets

### Services
- `GET /api/services` - List all services
- `GET /api/services/:service_id/queue` - Get queue status

### Counters
- `GET /api/counters` - List all counters
- `GET /api/counters/:counter_id` - Get counter details
- `GET /api/counters/service/:service_id` - Counters by service

## 🔄 Real-time Features (Socket.io)

### Events Emitted by Client
- `join-service` - Join service queue notifications
- `counter-login` - Staff member logs into counter
- `display-connect` - Display screen connects
- `ticket-generated` - New ticket created
- `ticket-called` - Ticket being served
- `ticket-completed` - Service completed
- `ticket-skipped` - Ticket skipped
- `ticket-recalled` - Ticket recalled
- `get-display-data` - Request display update

### Events Received by Client
- `ticket-generated` - New ticket available
- `ticket-called` - Ticket now being served
- `ticket-completed` - Service finished
- `ticket-skipped` - Ticket was skipped
- `ticket-recalled` - Ticket recalled
- `ticket-now-serving` - Display update
- `queue-updated` - Queue status changed
- `display-data` - Recent served tickets

## 🔐 Security

### Current Implementation
- **Staff Panel Password**: Default is `1234` (change in production)
- **CORS:** Configured for local network
- **Database Pool:** Connection pooling for performance

### Recommendations for Production
1. Change staff panel password
2. Implement proper authentication (JWT, OAuth2)
3. Add role-based access control
4. Use HTTPS/TLS encryption
5. Implement request rate limiting
6. Add input validation and sanitization
7. Use environment variables for all secrets
8. Implement database backups

## 📝 Environmental Configuration

### Backend `.env`
```
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=
DB_NAME=compass_qms
DB_PORT=3306
PORT=5000
NODE_ENV=development
SOCKET_CORS=http://localhost:5173
```

### Frontend `.env`
```
VITE_BACKEND_URL=http://localhost:5000
```

## 🎨 Daily Reset Logic

Ticket numbers reset daily for each service:
- CMP-REG-001, CMP-REG-002, ... (Registration)
- CMP-DOC-001, CMP-DOC-002, ... (Documents)
- CMP-INQ-001, CMP-INQ-002, ... (Inquiry)
- etc.

Reset triggers automatically based on `DATE(created_at)` = `CURDATE()` query filter.

## 🔧 Troubleshooting

### Backend Won't Start
```bash
# Check if port 5000 is in use
netstat -ano | findstr :5000

# Check database connection
npm run dev
```

### Frontend Won't Connect
```bash
# Clear node_modules and reinstall
rm -rf node_modules
npm install

# Check if backend is running
curl http://localhost:5000/health
```

### Socket.io Connection Issues
- Ensure backend CORS settings match frontend URL
- Check browser console for detailed errors
- Verify network connectivity between machines

### Database Connection Problems
- Verify MySQL server is running
- Check credentials in `.env`
- Ensure database exists: `mysql -u root -p compass_qms`

## 📊 Monitoring

### Backend Logs
Monitor for:
- Socket connection events
- Database query errors
- API request errors

### Frontend Console
Check browser DevTools for:
- Socket.io connection status
- API response errors
- React component errors

## 🌐 Network Setup

### Local Network Access
To access from other PCs on the network:

1. **Find your machine's IP**
   ```bash
   ipconfig
   ```

2. **Update frontend .env**
   ```
   VITE_BACKEND_URL=http://<YOUR_IP>:5000
   ```

3. **Access from other PC**
   ```
   http://<YOUR_IP>:5173
   ```

## 🎓 Usage Guide

### For Front Desk (Ticket Generator)
1. Select service type
2. Click "Generate Ticket"
3. Share ticket number with customer
4. Ticket appears on display screen

### For Staff (Counter Panel)
1. Select counter and enter password (default: 1234)
2. Click "Call Next" to serve waiting ticket
3. Operations: Complete, Skip, Recall
4. System broadcasts in real-time

### For Display Screen
1. Displays now serving ticket prominently
2. Shows last 3 completed tickets
3. Auto-updates via Socket.io
4. Large, easy-to-read fonts

## 📞 Support

For issues or questions:
- Check troubleshooting section
- Review console logs
- Verify database connection
- Ensure all services running

## 📄 License

COMPASS Maritime Training Center © 2024

---

**Version:** 1.0.0  
**Last Updated:** February 2024  
**Ready for Deployment:** Yes
