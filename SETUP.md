# COMPASS QMS - Setup Instructions

Complete step-by-step guide to install and run the COMPASS Queue Management System.

## 📋 Prerequisites

Before starting, ensure you have:

- **Windows 10/11** (or any OS with Node.js/MySQL)
- **Node.js 16+** - Download from https://nodejs.org
- **MySQL 8.0+** - Download from https://dev.mysql.com/downloads/mysql/
- **Text Editor** - VS Code, NotePad++, etc.
- **Command Prompt / PowerShell** - For running commands

### Verify Installations

```bash
# Check Node.js
node --version
npm --version

# Check MySQL
mysql --version
```

---

## 🗄️ Step 1: Database Setup

### 1.1 Start MySQL Server

**Windows:**
```bash
# If using XAMPP
cd C:\xampp
apache_start.bat
mysql_start.bat

# Or via Services
# Go to Services (services.msc) and start MySQL service
```

### 1.2 Create Database

```bash
# Connect to MySQL
mysql -u root -p

# If no password, just press Enter
mysql -u root

# You should see: mysql>
```

### 1.3 Run Schema Script

```bash
# In MySQL prompt:
source C:/xampp2/htdocs/counter/database/schema.sql;

# Or:
source c:\xampp2\htdocs\counter\database\schema.sql;

# Verify tables created:
USE compass_qms;
SHOW TABLES;

# You should see: services, counters, tickets
```

### 1.4 Verify Data

```sql
-- View inserted data
SELECT * FROM services;
SELECT * FROM counters;

-- Exit MySQL
EXIT;
```

---

## 🔧 Step 2: Backend Setup

### 2.1 Navigate to Backend

```bash
cd C:\xampp2\htdocs\counter\backend
```

### 2.2 Install Dependencies

```bash
npm install
```

This installs:
- express (web server)
- mysql2 (database driver)
- socket.io (real-time)
- cors (cross-origin)
- dotenv (configuration)
- nodemon (auto-reload for dev)

### 2.3 Configure Environment

```bash
# Copy example to actual .env file
copy .env.example .env

# Edit .env if needed (default values usually work)
# For XAMPP with default MySQL:
# DB_HOST=localhost
# DB_USER=root
# DB_PASSWORD=
# DB_NAME=compass_qms
# PORT=5000
```

### 2.4 Start Backend Server

```bash
# Production start
npm start

# Development start (with auto-reload)
npm run dev
```

**Expected Output:**
```
✅ COMPASS QMS Backend running on port 5000
🔌 Socket.io ready for connections
📊 API available at http://localhost:5000/api
❤️  Health check: http://localhost:5000/health
```

### 2.5 Test Backend

In another Command Prompt:
```bash
# Test API
curl http://localhost:5000/health

# Should return: {"status":"Server running","timestamp":"2024-02-12T..."}
```

**Keep this terminal open with backend running!**

---

## 🎨 Step 3: Frontend Setup

### 3.1 Open New Command Prompt

```bash
cd C:\xampp2\htdocs\counter\frontend
```

### 3.2 Install Dependencies

```bash
npm install
```

This installs:
- react (UI library)
- react-dom (React DOM)
- react-router-dom (navigation)
- socket.io-client (real-time)
- vite (build tool)

### 3.3 Configure Environment

```bash
# Copy example
copy .env.example .env

# Default settings usually work:
# VITE_BACKEND_URL=http://localhost:5000
```

### 3.4 Start Frontend Development Server

```bash
npm run dev
```

**Expected Output:**
```
  VITE v5.0.0  ready in xxx ms

  ➜  Local:   http://localhost:5173/
  ➜  press h to show help
```

---

## 🚀 Step 4: Access the System

### 4.1 Open Browser

Open your web browser (Chrome, Edge, Firefox):

```
http://localhost:5173
```

### 4.2 You Should See

A landing page with three options:
1. 🎫 Ticket Generator
2. 👥 Staff Panel
3. 📺 Display Screen

### 4.3 Test Each Module

#### Ticket Generator
- Go to: http://localhost:5173/ticket-generator
- Select a service (e.g., "Registration (REG)")
- Click "Generate Ticket"
- You should see: "CMP-REG-001" (or next number)

#### Staff Panel
- Go to: http://localhost:5173/staff-panel
- Click on a counter (e.g., "Counter 1")
- Enter password: `1234`
- Click "Login to Counter 1"
- Click "Call Next" (ticket from step above should appear)

#### Display Screen
- Go to: http://localhost:5173/display
- Should show "NOW SERVING" section
- Will update in real-time as staff call tickets

---

## 📊 Step 5: Multi-PC Network Setup

To use on multiple PCs on local network:

### 5.1 Find Your PC's IP Address

```bash
ipconfig
```

Look for IPv4 Address, e.g., `192.168.1.100`

### 5.2 Update Frontend Config

Edit `frontend\.env`:

```
VITE_BACKEND_URL=http://192.168.1.100:5000
```

### 5.3 Access from Other PC

From another PC on network:
```
http://192.168.1.100:5173
```

### 5.4 Recommended Setup

| Device | URL | Purpose |
|--------|-----|---------|
| Front Desk PC | http://localhost:5173/ticket-generator | Generate tickets |
| Counter 1 PC | http://192.168.1.100:5173/staff-panel | Staff operations |
| Counter 2 PC | http://192.168.1.100:5173/staff-panel | Staff operations |
| Display Screen PC | http://192.168.1.100:5173/display | Large display |

---

## 🔐 Security Notes

### Change Default Password

The default staff panel password is `1234`. 

To change it:
1. Edit `frontend/src/pages/StaffPanelPage.jsx`
2. Find this line: `const correctPassword = '1234'`
3. Change to your password
4. Save and the frontend will auto-reload

### Production Recommendations

1. Use strong passwords
2. Enable SSL/TLS (HTTPS)
3. Restrict network access
4. Implement user authentication
5. Regular database backups
6. Monitor system logs
7. Hide error messages in production

---

## 🛑 Stopping Services

To stop the system:

### Stop Backend
- Press `Ctrl + C` in backend terminal

### Stop Frontend
- Press `Ctrl + C` in frontend terminal

### Stop MySQL
- Windows Service: `services.msc` → Stop MySQL
- XAMPP: Click "Stop" buttons

---

## 🔄 Restarting

To restart everything:

1. **Database**: Ensure MySQL is running
2. **Backend**: Run `npm start` in backend folder
3. **Frontend**: Run `npm run dev` in frontend folder
4. **Access**: Go to `http://localhost:5173`

---

## 📝 Troubleshooting

### Issue: MySQL won't start
```bash
# Check if running
tasklist | findstr mysql

# Start service manually
net start MySQL80
```

### Issue: Port 5000 in use
```bash
# Find what's using port 5000
netstat -ano | findstr :5000

# Kill process (replace PID)
taskkill /PID 12345 /F
```

### Issue: Port 5173 in use
```bash
# Stop other processes
netstat -ano | findstr :5173
```

### Issue: npm install fails
```bash
# Clear npm cache
npm cache clean --force

# Try again
npm install
```

### Issue: Socket.io won't connect
1. Ensure backend is running
2. Check backend URL in frontend .env
3. Check browser console for errors
4. Verify CORS settings

### Issue: Database connection error
```bash
# Test MySQL connection
mysql -u root -p compass_qms

# Check .env settings in backend
cat backend\.env
```

---

## 📚 File Locations

Important file paths:

```
Database Schema:      C:\xampp2\htdocs\counter\database\schema.sql
Backend Config:       C:\xampp2\htdocs\counter\backend\.env
Frontend Config:      C:\xampp2\htdocs\counter\frontend\.env
Backend Code:         C:\xampp2\htdocs\counter\backend\
Frontend Code:        C:\xampp2\htdocs\counter\frontend\
```

---

## ✅ Verification Checklist

After setup, verify:

- [ ] MySQL running and compass_qms database exists
- [ ] `npm start` works in backend folder
- [ ] `npm run dev` works in frontend folder
- [ ] http://localhost:5000/health returns status
- [ ] http://localhost:5173 shows landing page
- [ ] Ticket Generator works (creates CMP-REG-001, etc.)
- [ ] Staff Panel works (calls next ticket)
- [ ] Display Screen updates in real-time
- [ ] Multiple browsers show real-time updates

---

## 🚀 You're Ready!

Once all checks pass, your COMPASS QMS is ready for:

✅ Real-time ticket generation  
✅ Multi-counter staff operations  
✅ Live display updates  
✅ Local network access  
✅ 24/7 queue management  

---

## 📞 Quick Reference

### Start Everything (Multiple terminals)

**Terminal 1 - MySQL:** (already running from XAMPP or Service)

**Terminal 2 - Backend:**
```bash
cd C:\xampp2\htdocs\counter\backend
npm start
```

**Terminal 3 - Frontend:**
```bash
cd C:\xampp2\htdocs\counter\frontend
npm run dev
```

**Then:** Open http://localhost:5173 in browser

---

## 📖 Documentation Links

- Node.js: https://nodejs.org/en/docs/
- Express: https://expressjs.com/
- React: https://react.dev/
- Socket.io: https://socket.io/docs/
- MySQL: https://dev.mysql.com/doc/
- Vite: https://vitejs.dev/guide/

---

**Version:** 1.0.0  
**Last Updated:** February 2024  
**Status:** Production Ready
