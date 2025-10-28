require('dotenv').config();
const bcrypt = require('bcrypt');
const { run, get } = require('../src/db/database');

async function seed() {
  const adminEmail = 'admin@hostel.test';
  const existing = await get('SELECT id FROM users WHERE email = ?', [adminEmail]);
  if (!existing) {
    const hash = await bcrypt.hash('admin123', 10);
    await run('INSERT INTO users (name, email, password_hash, role) VALUES (?,?,?,?)', ['Admin', adminEmail, hash, 'admin']);
    console.log('Created default admin: admin@hostel.test / admin123');
  } else {
    console.log('Admin already exists');
  }

  const rooms = [
    ['A101', 'Single', 1, 100.0],
    ['A102', 'Double', 2, 150.0],
    ['B201', 'Triple', 3, 200.0],
  ];
  for (const [number, type, capacity, price] of rooms) {
    await run('INSERT OR IGNORE INTO rooms (number, type, capacity, price) VALUES (?,?,?,?)', [number, type, capacity, price]);
  }
  console.log('Seed complete');
}

seed().then(()=>process.exit(0)).catch((e)=>{ console.error(e); process.exit(1); });
