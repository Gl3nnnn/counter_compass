const mysql = require('mysql2/promise');
require('dotenv').config();
const fs = require('fs');
const path = require('path');

async function runMigration() {
  let connection;
  try {
    console.log('🔌 Connecting to compass_qms database...');
    
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'compass_qms',
      port: process.env.DB_PORT || 3306,
      multipleStatements: true
    });

    console.log('✅ Connected\n');

    // Read migration file
    const migPath = path.join(__dirname, '../database/migration-staff-panel.sql');
    const migContent = fs.readFileSync(migPath, 'utf8');

    console.log('📝 Running Staff Panel migration...\n');
    
    // Parse and execute statements
    const lines = migContent.split('\n');
    let currentStatement = '';
    let executedCount = 0;
    
    for (const line of lines) {
      // Skip comment lines
      if (line.trim().startsWith('--')) {
        continue;
      }
      
      currentStatement += line + '\n';
      
      if (line.trim().endsWith(';')) {
        const stmt = currentStatement.trim().slice(0, -1).trim();
        
        if (stmt.length > 0) {
          try {
            const preview = stmt.replace(/\n/g, ' ').substring(0, 70);
            console.log(`   ✓ ${preview}${preview.length >= 70 ? '...' : ''}`);
            await connection.query(stmt);
            executedCount++;
          } catch (error) {
            // Handle non-blocking errors
            if (error.code === 'ER_TABLE_EXISTS_ERROR' || 
                error.code === 'ER_DUP_ENTRY' ||
                error.code === 'ER_DUP_KEY_NAME' ||
                error.code === 'ER_DUP_FIELDNAME' ||
                error.code === 'ER_DUP_KEYNAME') {
              console.log(`   ℹ️  Already exists`);
              executedCount++;
            } else {
              console.error(`   ❌ Error: ${error.message}`);
              throw error;
            }
          }
        }
        
        currentStatement = '';
      }
    }

    console.log(`\n✅ Migration completed! (${executedCount} statements executed)\n`);

    // Verify new tables
    const [tables] = await connection.query("SHOW TABLES");
    const tableNames = tables.map(t => Object.values(t)[0]);
    console.log('📊 Current tables in compass_qms:');
    tableNames.forEach(name => console.log(`   ✓ ${name}`));

    // Check notification preferences
    const [prefs] = await connection.query("SELECT COUNT(*) as count FROM notification_preferences");
    console.log(`\n🔔 Notification preferences: ${prefs[0].count} counters configured`);

    // Check counter services
    const [counterServices] = await connection.query("SELECT COUNT(*) as count FROM counter_services");
    console.log(`🔀 Counter-service mappings: ${counterServices[0].count} assignments\n`);

    await connection.end();
    process.exit(0);
  } catch (error) {
    console.error('❌ Migration failed:');
    console.error(`   Error: ${error.message}`);
    if (error.code) console.error(`   Code: ${error.code}`);
    
    if (connection) {
      await connection.end().catch(() => {});
    }
    process.exit(1);
  }
}

runMigration();
