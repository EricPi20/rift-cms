// Script to show IP address for network access
const os = require('os');

function getLocalIP() {
  const nets = os.networkInterfaces();
  for (const name of Object.keys(nets)) {
    for (const net of nets[name]) {
      if (net.family === 'IPv4' && !net.internal) {
        return net.address;
      }
    }
  }
  return 'localhost';
}

const ip = getLocalIP();
console.log('\n🌐 Network Access URL:');
console.log(`   http://${ip}:5173\n`);
console.log('📱 Use this URL on your laptop/phone to access the app\n');
