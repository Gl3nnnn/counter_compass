const mysql = require('mysql2/promise');
require('dotenv').config();
const fs = require('fs');
const path = require('path');

async function initializeDatabase() {
  let tempConnection;
  let dbConnection;
  
  try {
    // Connect to MySQL without selecting a database
    console.log('🔌 Connecting to MySQL...');
    console.log(`   Host: ${process.env.DB_HOST || 'localhost'}`);
    console.log(`   User: ${process.env.DB_USER || 'root'}`);
    console.log(`   Port: ${process.env.DB_PORT || 3306}`);
    
    tempConnection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      port: process.env.DB_PORT || 3306,
      multipleStatements: true
    });

    console.log('✅ Connected to MySQL\n');

    // Read the entire schema file
    const schemaPath = path.join(__dirname, '../database/schema.sql');
    const schemaContent = fs.readFileSync(schemaPath, 'utf8');

    console.log('📝 Executing database schema...\n');
    
    // Execute the entire schema at once (includes CREATE DATABASE and USE)
    // Split by semicolon but preserve commented lines
    const lines = schemaContent.split('\n');
    let currentStatement = '';
    
    for (const line of lines) {
      // Skip comment lines
      if (line.trim().startsWith('--')) {
        continue;
      }
      
      currentStatement += line + '\n';
      
      if (line.trim().endsWith(';')) {
        const stmt = currentStatement.trim().slice(0, -1).trim(); // Remove trailing semicolon
        
        if (stmt.length > 0) {
          try {
            const preview = stmt.replace(/\n/g, ' ').substring(0, 60);
            console.log(`   ✓ ${preview}${preview.length >= 60 ? '...' : ''}`);
            await tempConnection.query(stmt);
          } catch (error) {
            // Handle expected, non-blocking errors
            if (error.code === 'ER_DB_CREATE_EXISTS' || 
                error.code === 'ER_TABLE_EXISTS_ERROR' || 
                error.code === 'ER_DUP_ENTRY') {
              console.log(`   ℹ️  Already exists`);
            } else {
              console.error(`   ❌ Error: ${error.message}`);
              throw error;
            }
          }
        }
        
        currentStatement = '';
      }
    }

    console.log('\n✅ Database schema executed\n');
    console.log('🔌 Connecting to compass_qms database...');
    
    dbConnection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'compass_qms',
      port: process.env.DB_PORT || 3306,
      multipleStatements: true
    });

    console.log('✅ Connected\n');

    // Run migrations
    console.log('📝 Running display screens migration...\n');
    const displayMigPath = path.join(__dirname, '../database/migration-display-screens.sql');
    const displayMigContent = fs.readFileSync(displayMigPath, 'utf8');
    
    const displayLines = displayMigContent.split('\n');
    let displayStatement = '';
    
    for (const line of displayLines) {
      if (line.trim().startsWith('--')) {
        continue;
      }
      
      displayStatement += line + '\n';
      
      if (line.trim().endsWith(';')) {
        const stmt = displayStatement.trim().slice(0, -1).trim();
        
        if (stmt.length > 0) {
          try {
            const preview = stmt.replace(/\n/g, ' ').substring(0, 70);
            console.log(`   ✓ ${preview}${preview.length >= 70 ? '...' : ''}`);
            await dbConnection.query(stmt);
          } catch (error) {
            if (error.code === 'ER_TABLE_EXISTS_ERROR' || 
                error.code === 'ER_DUP_ENTRY' ||
                error.code === 'ER_DUP_KEYNAME') {
              console.log(`   ℹ️  Already exists`);
            } else {
              console.error(`   ❌ Error: ${error.message}`);
            }
          }
        }
        
        displayStatement = '';
      }
    }

    console.log('\n✅ Display screens migration complete\n');

    // Verify tables and data
    console.log(`\n📊 Database Tables Created (${tables.length}):`);
    for (const tableObj of tables) {
      const tableName = Object.values(tableObj)[0];
      console.log(`   ✓ ${tableName}`);
    }

    // Check service colors
    try {
      const [colors] = await dbConnection.query("SELECT * FROM service_colors");
      console.log(`\n🎨 Service Colors (${colors.length}):`);
      if (colors.length > 0) {
        for (const color of colors) {
          console.log(`   ✓ Service ${color.service_id}: ${color.icon_emoji} ${color.color_primary}`);
        }
      } else {
        console.log(`   ℹ️  No service colors defined`);
      }
    } catch (e) {
      console.log(`\n⚠️  Service colors table not found or error: ${e.message}`);
    }

    // Check services
    const [services] = await dbConnection.query("SELECT * FROM services");
    console.log(`\n🔧 Services (${services.length}):`);
    for (const service of services) {
      console.log(`   ✓ [${service.code}] ${service.name} (ID: ${service.id})`);
    }

    // If Payment service exists and has no tickets, remove it (cleanup)
    try {
      const [payRows] = await dbConnection.query(`SELECT id FROM services WHERE code = 'PAY' LIMIT 1`);
      if (payRows.length > 0) {
        const payId = payRows[0].id;
        const [ticketCount] = await dbConnection.query(`SELECT COUNT(*) as c FROM tickets WHERE service_id = ?`, [payId]);
        if (ticketCount[0].c === 0) {
          await dbConnection.query(`DELETE FROM services WHERE id = ?`, [payId]);
          console.log('\n🗑️  Removed unused Payment service (PAY) from services table');
        } else {
          console.log(`\n⚠️  Payment service (PAY) exists and has ${ticketCount[0].c} tickets; skipping deletion`);
        }
      }
    } catch (e) {
      // ignore cleanup errors
    }

    // Check counters - handle both legacy (service_id present) and new schema
    const [cols] = await dbConnection.query("SHOW COLUMNS FROM counters LIKE 'service_id'");
    if (cols.length > 0) {
      const [counters] = await dbConnection.query(`
        SELECT c.id, c.name, c.service_id, s.name as service_name, s.code 
        FROM counters c 
        LEFT JOIN services s ON c.service_id = s.id 
        ORDER BY c.id
      `);
      console.log(`\n🏪 Counters (${counters.length}):`);
      for (const counter of counters) {
        console.log(`   ✓ Counter ${counter.id}: ${counter.name} → ${counter.service_name || 'N/A'} (${counter.code || 'N/A'})`);
      }
    } else {
      const [counters] = await dbConnection.query(`SELECT id, name FROM counters ORDER BY id`);
      console.log(`\n🏪 Counters (${counters.length}):`);
      for (const counter of counters) {
        console.log(`   ✓ Counter ${counter.id}: ${counter.name}`);
      }
    }

    console.log('\n✅ Database initialization complete!\n');

    await dbConnection.end();
    process.exit(0);
  } catch (error) {
    console.error('\n❌ Database initialization failed:');
    console.error(`   Error: ${error.message}`);
    if (error.code) console.error(`   Code: ${error.code}`);
    if (error.sqlMessage) console.error(`   SQL: ${error.sqlMessage}`);
    
    if (tempConnection) {
      try {
        await tempConnection.end();
      } catch (e) {
        // Ignore cleanup errors
      }
    }
    if (dbConnection) {
      try {
        await dbConnection.end();
      } catch (e) {
        // Ignore cleanup errors
      }
    }
    
    process.exit(1);
  }
}

initializeDatabase();
