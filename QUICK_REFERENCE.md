# COMPASS QMS - Quick Reference Guide

## 🚀 Quick Start (30 seconds)

### Prerequisites Check
```bash
node --version    # Need 16+
npm --version     # Should work with Node
mysql -u root -p  # MySQL 8.0+
```

### Terminal 1: Database & Backend
```bash
# Start MySQL (Windows XAMPP)
c:/xampp/xampp_start.exe

# Setup database
mysql -u root compass_qms < database/schema.sql

# Start backend
cd backend
npm install
npm start
```

### Terminal 2: Frontend
```bash
cd frontend
npm install
npm run dev
```

### Access System
```
http://localhost:5173
```

---

## 📱 System Modules

### 1. Ticket Generator (`/ticket-generator`)
**For:** Front desk staff  
**Purpose:** Issue tickets to customers

```
┌─────────────────────┐
│  SELECT SERVICE    │
│  ┌──────────────┐  │
│  │ Registration │  │
│  │ Documents    │  │
│  │ Inquiry      │  │
│  └──────────────┘  │
├─────────────────────┤
│ [Generate Ticket]   │
├─────────────────────┤
│ Your Ticket:        │
│ CMP-REG-001        │
└─────────────────────┘
```

### 2. Staff Panel (`/staff-panel`)
**For:** Counter staff  
**Purpose:** Manage customer service per counter

```
Login:
┌──────────────────────┐
│ SELECT COUNTER       │
│ [Counter 1] [C2] ... │
│ PASSWORD: ••••       │
│ [Login to Counter 1] │
└──────────────────────┘

Operations:
┌──────────────────────────────┐
│ Counter 1 - Registration      │
├──────────────────────────────┤
│ NOW SERVING: CMP-REG-001     │
├──────────────────────────────┤
│ [Call Next] [Recall]         │
│ [Skip]      [Complete]       │
└──────────────────────────────┘
```

### 3. Display Screen (`/display`)
**For:** Waiting area display  
**Purpose:** Show current ticket information

```
┌────────────────────────────┐
│   NOW SERVING              │
│   CMP-REG-001              │
│   Counter 1                │
├────────────────────────────┤
│ Recently Completed:        │
│ ├─ CMP-REG-003 (Counter 2) │
│ ├─ CMP-DOC-001 (Counter 3) │
│ └─ CMP-INQ-001 (Counter 5) │
└────────────────────────────┘
```

---

## 🗃️ File Structure

```
FRONTEND
├── pages/
│   ├── TicketGeneratorPage.jsx  ← Ticket generation
│   ├── StaffPanelPage.jsx        ← Counter operations
│   └── DisplayScreenPage.jsx     ← Display screen
├── components/
│   └── Logo.jsx                  ← Logo component
├── services/
│   ├── apiService.js             ← API calls
│   └── socketService.js          ← WebSocket events
└── styles/
    ├── global.css
    ├── TicketGenerator.css
    ├── StaffPanel.css
    └── DisplayScreen.css

BACKEND
├── models/
│   ├── TicketModel.js            ← Database operations
│   └── ServiceModel.js
├── controllers/
│   └── TicketController.js       ← Business logic
├── routes/
│   └── api.js                    ← API endpoints
├── config/
│   └── database.js               ← MySQL connection
└── server.js                     ← Main server

DATABASE
└── schema.sql                    ← MySQL structure
```

---

## 🔧 Common Commands

### Backend Management

```bash
# Start
npm start

# Development mode (auto-reload)
npm run dev

# Stop
Ctrl + C

# Check if running
curl http://localhost:5000/health
```

### Frontend Management

```bash
# Development server
npm run dev

# Production build
npm run build

# Preview build
npm run preview

# Stop
Ctrl + C
```

### Database Management

```bash
# Access MySQL
mysql -u root -p

# Use database
USE compass_qms;

# View tables
SHOW TABLES;

# View services
SELECT * FROM services;

# View today's tickets
SELECT * FROM tickets WHERE DATE(created_at) = CURDATE();

# View counters
SELECT * FROM counters;

# Reset ticket numbers (auto-done daily)
DELETE FROM tickets WHERE DATE(created_at) < CURDATE();
```

---

## 🚨 Troubleshooting Quick Fixes

### Backend won't start
```bash
# Port 5000 in use
netstat -ano | findstr :5000
# Kill process if needed
taskkill /PID <PID> /F

# Database connection failed
# Check .env file in backend folder
```

### Frontend won't connect
```bash
# Check if backend is running
curl http://localhost:5000/health

# Clear frontend cache
rm -rf node_modules
npm install

# Check .env VITE_BACKEND_URL
```

### Socket.io not working
```bash
# Browser console shows connection error
# Check backend CORS settings
# Verify network connectivity
# Restart backend: npm start
```

### Database issues
```bash
# Can't access database
mysql -u root

# Forgot password - reset it
mysqld --skip-grant-tables
mysql -u root
FLUSH PRIVILEGES;
ALTER USER 'root'@'localhost' IDENTIFIED BY 'newpassword';

# Database doesn't exist
mysql < database/schema.sql
```

---

## 🔐 Default Credentials

**Staff Panel Password:** `1234`

⚠️ **CHANGE IN PRODUCTION!**

Edit: `frontend/src/pages/StaffPanelPage.jsx`
Line: `const correctPassword = '1234'`

---

## 📊 Ticket Numbering

**Format:** `CMP-{SERVICE}-{NUMBER}`

Examples:
- `CMP-REG-001` - Registration ticket 1
- `CMP-DOC-015` - Document ticket 15
- `CMP-INQ-003` - Inquiry ticket 3
 - `CMP-DOC-015` - Document ticket 15
 - `CMP-INQ-003` - Inquiry ticket 3

**Daily Reset:** Automatic at midnight (based on server date)

---

## 🔄 Real-time Features

### Auto-Update Triggers

| Event | Broadcast | Latency |
|-------|-----------|---------|
| Ticket Generated | service room + display | <100ms |
| Ticket Called | service room + display | <150ms |
| Ticket Completed | service room + display | <200ms |
| Ticket Skipped | service room | <150ms |
| Ticket Recalled | service room + display | <150ms |

### Socket Rooms

```javascript
// Auto-joined rooms:
'service-1'    // Registration queue
'service-2'    // Documents queue
'service-3'    // Inquiry queue
'counter-1'    // Counter 1 staff
'counter-2'    // Counter 2 staff
// ... more counters
'display-screen' // Main display only
```

---

## 📈 Performance Tips

### Backend
- Monitor CPU/Memory with `pm2 monit`
- Check slowest queries in MySQL
- Use indexes for faster lookups

### Frontend
- Clear browser cache if issues
- Check browser DevTools Performance tab
- Minimize re-renders with React.memo

### Database
- Run `ANALYZE TABLE` monthly
- Monitor connection pool
- Check slow query log

---

## 🌐 Network Setup

### Single Machine
```
Browser: http://localhost:5173
```

### Multiple Machines

1. **Find server IP:**
   ```bash
   ipconfig
   # Look for IPv4 Address: 192.168.x.x
   ```

2. **Update frontend .env:**
   ```
   VITE_BACKEND_URL=http://192.168.x.x:5000
   ```

3. **Access from other PCs:**
   ```
   http://192.168.x.x:5173/ticket-generator
   http://192.168.x.x:5173/staff-panel
   http://192.168.x.x:5173/display
   ```

---

## 📝 API Endpoints (Quick Reference)

```
GET  /api/services              - All services
GET  /api/services/1/queue      - Queue status
POST /api/tickets/generate      - New ticket
GET  /api/tickets/123           - Get ticket
POST /api/tickets/call-next     - Call next ticket
POST /api/tickets/complete      - Mark done
POST /api/tickets/skip          - Skip ticket
POST /api/tickets/recall        - Recall ticket
GET  /api/tickets/recent/served - Last 3 done
GET  /api/counters              - All counters
GET  /health                    - Server status
```

---

## 🎨 Logo Setup

Place logo file `2.png` in `frontend/public/`:

```
frontend/public/2.png
```

Used in:
- Ticket Generator page
- Staff Panel page
- Display Screen page

---

## 📞 Support

| Issue | Check |
|-------|-------|
| No tickets generating | Backend running? Database connected? |
| Staff can't login | Wrong password? Check console |
| Display not updating | Socket.io connected? Check network |
| Slow performance | CPU/Memory usage? DB queries? |
| Can't access from other PC | Firewall? IP address? Backend URL? |

---

## ✅ Pre-Deployment Checklist

- [ ] MySQL running and schema installed
- [ ] Backend starts without errors
- [ ] Frontend builds successfully
- [ ] Can generate ticket (CMP-REG-001)
- [ ] Can call next ticket on staff panel
- [ ] Display screen updates in real-time
- [ ] Password changed from default
- [ ] Environment variables configured
- [ ] Logo file (2.png) in place
- [ ] All 4 services visible

---

## 🔗 Useful Links

- [Node.js](https://nodejs.org/)
- [Express](https://expressjs.com/)
- [React](https://react.dev/)
- [Socket.io](https://socket.io/)
- [MySQL](https://dev.mysql.com/)
- [Vite](https://vitejs.dev/)

---

**Version:** 1.0.0  
**Quick Reference**  
**Last Updated:** February 2024
