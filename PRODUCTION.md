# COMPASS QMS - Deployment & Production Guide

## 🚀 Production Deployment Checklist

Complete this checklist before deploying to production:

### Security ✅

- [ ] Change default staff panel password (currently: 1234)
- [ ] Enable HTTPS/TLS encryption
- [ ] Add JWT or OAuth2 authentication
- [ ] Implement role-based access control (RBAC)
- [ ] Add request validation for all API endpoints
- [ ] Implement SQL injection protection (already done with parameterized queries)
- [ ] Add CSRF protection to forms
- [ ] Enable rate limiting on APIs
- [ ] Hide stack traces in error messages
- [ ] Use environment variables for all secrets
- [ ] Disable debug logging in production
- [ ] Add logging for security events

### Database ✅

- [ ] Backup strategy implemented
- [ ] Database user with limited privileges created
- [ ] Version MySQL to 8.0+
- [ ] Enable binary logging for replication
- [ ] Set up automated daily backups
- [ ] Test backup/restore procedure
- [ ] Configure slow query logging
- [ ] Optimize indexes for production load
- [ ] Set max_connections appropriately
- [ ] Enable query caching

### Backend ✅

- [ ] Environment variables configured (.env file)
- [ ] Error handling improved (no internal details exposed)
- [ ] Logging configured (Winston, Morgan)
- [ ] API rate limiting enabled
- [ ] CORS properly configured for production domain
- [ ] Input validation on all routes
- [ ] Database connection pooling optimized
- [ ] Compression enabled (gzip)
- [ ] Static files cached properly
- [ ] Health check endpoint working
- [ ] Graceful shutdown implemented
- [ ] Process monitoring (PM2, nodemon)

### Frontend ✅

- [ ] Production build created (npm run build)
- [ ] Environment variables set for production API
- [ ] Error boundaries implemented
- [ ] Console warnings/errors cleaned up
- [ ] Analytics implemented
- [ ] Performance optimized (tree-shaking, minification)
- [ ] SEO metadata added
- [ ] Accessibility (WCAG) compliance
- [ ] Browser compatibility checked
- [ ] Service worker for offline support (optional)
- [ ] Cache headers configured
- [ ] Logo (2.png) optimized

### Infrastructure ✅

- [ ] Server specs adequate (dual core, 2+GB RAM recommended)
- [ ] Network connectivity stable (>=10Mbps)
- [ ] Backup internet connection
- [ ] UPS/Power backup system
- [ ] Physical security of server
- [ ] Network monitoring set up
- [ ] Firewall rules configured
- [ ] DDoS protection (optional)
- [ ] Load balancer configured (optional)
- [ ] CDN for static assets (optional)

### Monitoring & Logging ✅

- [ ] Application monitoring enabled
- [ ] Error tracking (Sentry, New Relic)
- [ ] Uptime monitoring
- [ ] Log aggregation setup
- [ ] Alert system configured
- [ ] Dashboard created for ops team
- [ ] Incident response plan
- [ ] Performance baselines established
- [ ] User activity logging

### Testing ✅

- [ ] Unit tests passing
- [ ] Integration tests passing
- [ ] Load testing completed
- [ ] User acceptance testing (UAT)
- [ ] Security testing performed
- [ ] Browser compatibility testing
- [ ] Mobile responsiveness verified
- [ ] Network degradation testing
- [ ] Failover testing

### Documentation ✅

- [ ] README updated with production info
- [ ] API documentation complete
- [ ] Deployment procedures documented
- [ ] Rollback procedures documented
- [ ] Troubleshooting guide created
- [ ] Admin manual prepared
- [ ] User training materials ready
- [ ] Emergency contacts listed

### Operations ✅

- [ ] DevOps team trained
- [ ] Support team trained
- [ ] User documentation provided
- [ ] Change management process in place
- [ ] Rollback plan ready
- [ ] Maintenance window schedule
- [ ] Update strategy defined

---

## 🔧 Production Setup Steps

### 1. Server Preparation

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Node.js LTS
curl -sL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# Install MySQL Server
sudo apt install -y mysql-server

# Install nginx (reverse proxy)
sudo apt install -y nginx

# Install PM2 (process manager)
npm install -g pm2
```

### 2. Database Setup

```bash
# Secure MySQL
sudo mysql_secure_installation

# Create database and user
sudo mysql -u root -p < database/schema.sql

# Create limited privileged user
mysql -u root -p
CREATE USER 'compass_qms'@'localhost' IDENTIFIED BY 'strong_password';
GRANT ALL PRIVILEGES ON compass_qms.* TO 'compass_qms'@'localhost';
FLUSH PRIVILEGES;
EXIT;
```

### 3. Backend Deployment

```bash
cd backend

# Install production dependencies
npm install --production

# Create production .env
cp .env.example .env
# Edit .env with production values:
# - DB_HOST, DB_USER, DB_PASSWORD
# - PORT=5000
# - NODE_ENV=production
# - SOCKET_CORS=https://yourdomain.com

# Start with PM2
pm2 start server.js --name "compass-backend"
pm2 save
pm2 startup
```

### 4. Frontend Deployment

```bash
cd frontend

# Build production bundle
npm run build

# Result: dist/ folder with optimized files

# Copy to web server
sudo cp -r dist/* /var/www/compass-qms/html/

# Set permissions
sudo chown -R www-data:www-data /var/www/compass-qms
sudo chmod -R 755 /var/www/compass-qms
```

### 5. Nginx Configuration

Create `/etc/nginx/sites-available/compass-qms`:

```nginx
upstream compass_backend {
    server 127.0.0.1:5000;
}

server {
    listen 80;
    server_name yourdomain.com;
    
    # Redirect to HTTPS
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name yourdomain.com;
    
    # SSL certificates (use Let's Encrypt)
    ssl_certificate /etc/letsencrypt/live/yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/yourdomain.com/privkey.pem;
    
    # Security headers
    add_header Strict-Transport-Security "max-age=31536000" always;
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header X-Content-Type-Options "nosniff" always;
    
    # Frontend (static files)
    location / {
        root /var/www/compass-qms/html;
        try_files $uri $uri/ /index.html;
    }
    
    # API proxy
    location /api {
        proxy_pass http://compass_backend;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
    
    # Socket.io WebSocket
    location /socket.io {
        proxy_pass http://compass_backend/socket.io;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
    
    # Gzip compression
    gzip on;
    gzip_types text/html text/plain text/css text/javascript 
               application/json application/javascript application/xml+rss;
    
    # Cache static assets
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2)$ {
        expires 30d;
        add_header Cache-Control "public, immutable";
    }
}
```

Enable the site:

```bash
sudo ln -s /etc/nginx/sites-available/compass-qms /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

### 6. SSL Certificate (Let's Encrypt)

```bash
# Install certbot
sudo apt install -y certbot python3-certbot-nginx

# Get certificate
sudo certbot certonly --nginx -d yourdomain.com -d www.yourdomain.com

# Auto-renewal
sudo certbot renew --dry-run
```

### 7. Monitoring Setup

```bash
# Install monitoring tools
npm install -g pm2-monitoring

# Link PM2 to cloud monitoring
pm2 link <secret_key> <public_key>

# View logs
pm2 logs compass-backend
```

---

## 📊 Performance Tuning

### Backend Optimization

```javascript
// compression.js
const compression = require('compression')
app.use(compression())

// Connection pooling
const pool = mysql.createPool({
  connectionLimit: 20,
  queueLimit: 10,
  enableKeepAlive: true,
  keepAliveInitialDelayMs: 0
})

// Clustering
const cluster = require('cluster')
if (cluster.isMaster) {
  for (let i = 0; i < os.cpus().length; i++) {
    cluster.fork()
  }
}
```

### Database Optimization

```sql
-- Analyze tables
ANALYZE TABLE tickets;
ANALYZE TABLE services;
ANALYZE TABLE counters;

-- Check indexes
SHOW INDEX FROM tickets;

-- Optimize tables
OPTIMIZE TABLE tickets;
```

### Frontend Optimization

```javascript
// vite.config.js - Production build settings
export default {
  build: {
    minify: 'terser',
    reportCompressedSize: true,
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom', 'socket.io-client']
        }
      }
    }
  }
}
```

---

## 🚨 Disaster Recovery

### Backup Strategy

```bash
# Automated daily backup
# crontab -e
0 2 * * * mysqldump -u compass_qms -p'password' compass_qms > /backups/compass_qms_$(date +\%Y\%m\%d).sql

# Backup to cloud
0 3 * * * aws s3 cp /backups/ s3://compass-backups/ --recursive
```

### Restore Procedure

```bash
mysql -u compass_qms -p compass_qms < /backups/compass_qms_20240212.sql
```

### Failover Setup

```bash
# Database replication
# Master MySQL config
server-id = 1
log_bin = mysql-bin
binlog_do_db = compass_qms

# Slave MySQL config
server-id = 2
relay-log = mysql-relay-bin
read-only = 1
```

---

## 🔍 Monitoring Checklist

### Daily
- [ ] Check error logs
- [ ] Verify database integrity
- [ ] Monitor CPU/Memory usage
- [ ] Check backup completion

### Weekly
- [ ] Review performance metrics
- [ ] Check for slow queries
- [ ] Verify SSL certificate validity
- [ ] Test disaster recovery

### Monthly
- [ ] Security audit
- [ ] Capacity planning
- [ ] Update dependencies
- [ ] Review user feedback

---

## 🆘 Emergency Procedures

### High CPU Usage
```bash
# Identify process
ps aux | sort -rnk 3,3 | head -1

# Check database connections
show processlist;

# Kill slow query
kill <process_id>;
```

### Database Connection Errors
```bash
# Check MySQL status
sudo systemctl status mysql

# Restart MySQL
sudo systemctl restart mysql

# Check the logs
tail -100 /var/log/mysql/error.log
```

### WebSocket Connection Failures

```bash
# Verify Socket.io is running
curl http://localhost:5000/socket.io/?EIO=4&transport=polling

# Check nginx proxy configuration
sudo nginx -t

# Restart nginx
sudo systemctl reload nginx
```

---

## 📞 Support Resources

**Production Issues:**
- Check application logs: `pm2 logs compass-backend`
- Check system logs: `journalctl -u nginx -f`
- Check MySQL: `sudo tail -50 /var/log/mysql/error.log`

**Common Issues:**

| Issue | Cause | Solution |
|-------|-------|----------|
| Users can't connect | Backend down | `pm2 restart compass-backend` |
| Slow responses | High load | Scale horizontally or optimize queries |
| Database errors | Connection pool | Restart MySQL service |
| Socket timeout | Network latency | Check network, increase timeout |

---

## ✅ Go-Live Checklist

- [ ] All tests passing
- [ ] Security audit complete
- [ ] Performance testing done
- [ ] Team training complete
- [ ] User documentation ready
- [ ] Monitoring active
- [ ] Backup/restore tested
- [ ] Incident response plan ready
- [ ] Stakeholders notified
- [ ] Launch window scheduled

---

**Version:** 1.0.0  
**Status:** Production Ready  
**Last Updated:** February 2024
