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

    // Check serving tickets
    const [servingTickets] = await c.query(`
      SELECT t.id, t.ticket_number, t.service_id, t.status, t.called_at, t.counter_id, s.code, s.name
      FROM tickets t
      LEFT JOIN services s ON t.service_id = s.id
      WHERE t.status = 'serving'
      LIMIT 2
    `);

    console.log('📊 Sample Serving Tickets:');
    if (servingTickets.length > 0) {
      servingTickets.forEach((t, i) => {
        console.log(`\n  Ticket ${i + 1}:`);
        console.log(`    Number: ${t.ticket_number}`);
        console.log(`    Service ID: ${t.service_id}`);
        console.log(`    Service Code: ${t.code}`);
        console.log(`    Service Name: ${t.name}`);
        console.log(`    Counter: ${t.counter_id}`);
        console.log(`    Called At: ${t.called_at}`);
      });
    } else {
      console.log('\n  No serving tickets');
    }

    // Check now-serving API response
    const [nowServingData] = await c.query(`
      SELECT t.*, s.name as service_name, s.code, c.name as counter_name,
             sc.color_primary, sc.color_secondary, sc.color_text, sc.icon_emoji
      FROM tickets t
      JOIN services s ON t.service_id = s.id
      LEFT JOIN counters c ON t.counter_id = c.id
      LEFT JOIN service_colors sc ON t.service_id = sc.service_id
      WHERE t.status = 'serving'
      LIMIT 1
    `);

    console.log('\n📡 Now-Serving API Response:');
    if (nowServingData.length > 0) {
      const t = nowServingData[0];
      console.log(`  Ticket: ${t.ticket_number}`);
      console.log(`  Service Code: ${t.code}`);
      console.log(`  Service Name: ${t.service_name}`);
      console.log(`  Icon Emoji: ${t.icon_emoji || '🎫'}`);
      console.log(`  Color Primary: ${t.color_primary || '#667eea'}`);
      console.log(`  Called At: ${t.called_at || 'N/A'}`);
    } else {
      console.log('\n  No serving tickets in API query');
    }

    await c.end();
  } catch(e) {
    console.error('Error:', e.message);
    console.error(e);
    process.exit(1);
  }
})();
