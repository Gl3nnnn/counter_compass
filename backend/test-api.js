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

    console.log('📡 Testing API endpoints...\n');

    // Test 1: getServices
    console.log('1️⃣  /api/services');
    const [services] = await c.query('SELECT id, name, code FROM services ORDER BY id');
    console.log('   Services:', services.length);
    services.forEach(s => console.log(`     - ${s.id}: [${s.code}] ${s.name}`));

    // Test 2: getServiceColors
    console.log('\n2️⃣  /api/services/colors');
    const [colors] = await c.query(`
      SELECT sc.*, s.name, s.code FROM service_colors sc
      JOIN services s ON sc.service_id = s.id
      ORDER BY sc.service_id
    `);
    console.log('   Colors:', colors.length);
    colors.forEach(c => console.log(`     - Service ${c.service_id}: ${c.icon_emoji} ${c.color_primary}`));

    // Test 3: getNowServing
    console.log('\n3️⃣  /api/tickets/now-serving (Serving tickets)');
    const [nowServing] = await c.query(`
      SELECT t.*, s.name as service_name, s.code, c.name as counter_name,
             sc.color_primary, sc.color_secondary, sc.color_text, sc.icon_emoji
      FROM tickets t
      JOIN services s ON t.service_id = s.id
      LEFT JOIN counters c ON t.counter_id = c.id
      LEFT JOIN service_colors sc ON t.service_id = sc.service_id
      WHERE t.status = 'serving'
      ORDER BY t.called_at DESC
    `);
    
    if (nowServing.length > 0) {
      console.log('   Serving tickets:', nowServing.length);
      nowServing.slice(0, 2).forEach((t, i) => {
        console.log(`\n   Ticket ${i + 1}:`);
        console.log(`     - Number: ${t.ticket_number}`);
        console.log(`     - Service: [${t.code}] ${t.service_name}`);
        console.log(`     - Icon: ${t.icon_emoji || 'undefined'}`);
        console.log(`     - Color: ${t.color_primary || 'undefined'}`);
        console.log(`     - Called At: ${t.called_at || 'undefined'}`);
        console.log(`     - Counter: ${t.counter_id || 'null'}`);
      });
    } else {
      console.log('   No serving tickets');
    }

    // Test 4: Check service colors for specific services
    console.log('\n4️⃣  Service Colors by Service ID');
    for (const service of services) {
      const [colorData] = await c.query(
        'SELECT * FROM service_colors WHERE service_id = ?',
        [service.id]
      );
      if (colorData.length > 0) {
        const color = colorData[0];
        console.log(`     Service ${service.id} (${service.code}): ✓ ${color.icon_emoji} ${color.color_primary}`);
      } else {
        console.log(`     Service ${service.id} (${service.code}): ❌ NO COLOR DATA`);
      }
    }

    console.log('\n✅ API test complete');
    await c.end();
  } catch(e) {
    console.error('Error:', e.message);
    process.exit(1);
  }
})();
