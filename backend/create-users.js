const mysql = require('mysql2/promise');
const bcrypt = require('bcrypt');
require('dotenv').config();

async function createUsers() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'compass_qms',
    port: process.env.DB_PORT || 3306
  });

  const users = [
    { username: 'admin', password: 'admin123', role: 'admin' },
    { username: 'staff1', password: 'staff123', role: 'staff' },
    { username: 'staff2', password: 'staff123', role: 'staff' },
    { username: 'supervisor', password: 'super123', role: 'supervisor' }
  ];

  for (const user of users) {
    const hashed = await bcrypt.hash(user.password, 10);
    try {
      await connection.execute(
        'INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)',
        [user.username, hashed, user.role]
      );
      console.log(`Created user: ${user.username} (${user.role})`);
    } catch (e) {
      if (e.code === 'ER_DUP_ENTRY') {
        console.log(`User ${user.username} already exists`);
      } else {
        console.error(`Error creating ${user.username}:`, e.message);
      }
    }
  }

  await connection.end();
  console.log('Default users setup complete');
}

createUsers().catch(console.error);
