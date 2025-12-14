// Simple tunnel starter - uses localtunnel (no registration needed)
const { spawn } = require('child_process');

console.log('🚀 Starting dev server...\n');

// Start Vite
const vite = spawn('npm', ['run', 'dev'], {
  stdio: 'inherit',
  shell: true
});

// Wait a bit for Vite to start, then start tunnel
setTimeout(() => {
  console.log('\n📡 Creating public tunnel...');
  console.log('   (This bypasses firewall restrictions)\n');
  
  const tunnel = spawn('npx', ['--yes', 'localtunnel', '--port', '5173'], {
    stdio: 'inherit',
    shell: true
  });

  // Cleanup on exit
  process.on('SIGINT', () => {
    vite.kill();
    tunnel.kill();
    process.exit();
  });
}, 3000);
