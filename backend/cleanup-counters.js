const mysql = require('mysql2/promise');
require('dotenv').config();

async function cleanupCounters() {
  let conn;
  try {
    conn = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'compass_qms',
      port: process.env.DB_PORT || 3306,
    });

    console.log('🔌 Connected to compass_qms');

    const [all] = await conn.query('SELECT id FROM counters ORDER BY id ASC');
    if (all.length <= 8) {
      console.log(`✅ Counters are already ${all.length} (<=8). No cleanup needed.`);
      await conn.end();
      process.exit(0);
    }

    const keep = all.slice(0, 8).map(r => r.id);
    const remove = all.slice(8).map(r => r.id);

    console.log(`Keeping counters: ${keep.join(', ')}`);
    console.log(`Removing counters: ${remove.join(', ')}`);

    // Begin destructive cleanup: remove transfer, preference and service mappings referencing removed counters
    try {
      console.log('ℹ️  Disabling foreign key checks');
      await conn.query('SET FOREIGN_KEY_CHECKS = 0');

      // Delete transfer history rows touching removed counters
      const [dt] = await conn.query('DELETE FROM ticket_transfers WHERE from_counter_id IN (?) OR to_counter_id IN (?)', [remove, remove]);
      console.log(`Deleted ${dt.affectedRows} ticket_transfers entries referencing removed counters`);

      // Delete notification preferences for removed counters
      try {
        const [dn] = await conn.query('DELETE FROM notification_preferences WHERE counter_id IN (?)', [remove]);
        console.log(`Deleted ${dn.affectedRows} notification_preferences entries`);
      } catch (e) {
        // ignore if table missing
      }

      // Delete counter_services mappings
      try {
        const [dcs] = await conn.query('DELETE FROM counter_services WHERE counter_id IN (?)', [remove]);
        console.log(`Deleted ${dcs.affectedRows} counter_services mappings`);
      } catch (e) {
        // ignore
      }

      // Unassign tickets referencing removed counters
      const [res] = await conn.query('UPDATE tickets SET counter_id = NULL WHERE counter_id IN (?)', [remove]);
      console.log(`Unassigned ${res.affectedRows} tickets from removed counters`);

      // Finally remove counters
      const [del] = await conn.query('DELETE FROM counters WHERE id IN (?)', [remove]);
      console.log(`Deleted ${del.affectedRows} extra counters`);

      console.log('ℹ️  Re-enabling foreign key checks');
      await conn.query('SET FOREIGN_KEY_CHECKS = 1');
    } catch (e) {
      console.error('❌ Error during destructive cleanup:', e.message || e);
      try { await conn.query('SET FOREIGN_KEY_CHECKS = 1'); } catch (er) {}
      throw e;
    }

    console.log('✅ Counter cleanup complete. 8 counters remain.');
    await conn.end();
    process.exit(0);
  } catch (error) {
    console.error('❌ Counter cleanup failed:', error.message || error);
    if (conn) try { await conn.end(); } catch(e){}
    process.exit(1);
  }
}

cleanupCounters();
