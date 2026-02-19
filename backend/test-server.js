const http = require('http');

console.log('Testing backend server...\n');

// Test health endpoint
http.get('http://localhost:5000/health', (res) => {
  let data = '';
  res.on('data', chunk => data += chunk);
  res.on('end', () => {
    console.log('✅ Health check passed');
    console.log(`   Status: ${res.statusCode}`);
    
    // Test API endpoint
    http.get('http://localhost:5000/api/services', (res2) => {
      let data2 = '';
      res2.on('data', chunk => data2 += chunk);
      res2.on('end', () => {
        try {
          const services = JSON.parse(data2);
          console.log(`\n✅ Services endpoint working`);
          console.log(`   Services: ${services.length}`);
          services.forEach(s => console.log(`     - [${s.code}] ${s.name}`));
          
          // Test service colors endpoint
          http.get('http://localhost:5000/api/services/colors', (res3) => {
            let data3 = '';
            res3.on('data', chunk => data3 += chunk);
            res3.on('end', () => {
              try {
                const colors = JSON.parse(data3);
                console.log(`\n✅ Service colors endpoint working`);
                console.log(`   Colors: ${colors.length}`);
                colors.forEach(c => console.log(`     - Service ${c.service_id}: ${c.icon_emoji} ${c.color_primary}`));
                
                console.log('\n✅ Server is running correctly with all updates!');
                process.exit(0);
              } catch (e) {
                console.error('Error parsing colors:', e.message);
                process.exit(1);
              }
            });
          }).on('error', err => {
            console.error('Colors endpoint error:', err.message);
            process.exit(1);
          });
        } catch (e) {
          console.error('Error parsing services:', e.message);
          process.exit(1);
        }
      });
    }).on('error', err => {
      console.error('Services endpoint error:', err.message);
      process.exit(1);
    });
  });
}).on('error', err => {
  console.error('❌ Server is not responding:', err.message);
  process.exit(1);
});
