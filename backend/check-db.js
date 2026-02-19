require('dotenv').config();
const mysql = require('mysql2/promise');

(async () => {
  try {
    const c = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: 'compass_qms'
    });

    const [services] = await c.query('SELECT id, code, name FROM services ORDER BY id');
    const [colors] = await c.query('SELECT service_id, icon_emoji, color_primary FROM service_colors ORDER BY service_id');
    const [tickets] = await c.query('SELECT COUNT(*) as count, status FROM tickets GROUP BY status');

    console.log('📋 Services:');
    services.forEach(r => console.log(`  ${r.id}: [${r.code}] ${r.name}`));

    console.log('\n🎨 Service Colors:');
    colors.forEach(r => console.log(`  Service ${r.service_id}: ${r.icon_emoji} ${r.color_primary}`));

    console.log('\n📊 Tickets by Status:');
    tickets.forEach(r => console.log(`  ${r.status}: ${r.count}`));

    console.log('\n✅ Database state verified');
    await c.end();
  } catch(e) {
    console.error('Error:', e.message);
    process.exit(1);
  }
})();
