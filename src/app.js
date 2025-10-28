const express = require('express');
const path = require('path');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const session = require('express-session');
const bcrypt = require('bcrypt');
const Joi = require('joi');
const { run, get, all } = require('./db/database');

const app = express();

// Middleware
app.use(morgan('dev'));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(cookieParser());
app.use('/public', express.static(path.join(__dirname, 'public')));

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(session({
  secret: process.env.SESSION_SECRET || 'dev_secret',
  resave: false,
  saveUninitialized: false,
}));

// Helpers
function ensureAuth(req, res, next) {
  if (req.session && req.session.user) return next();
  res.redirect('/login');
}
function ensureAdmin(req, res, next) {
  if (req.session?.user?.role === 'admin') return next();
  return res.status(403).send('Forbidden');
}
app.use((req, res, next) => {
  res.locals.user = req.session.user || null;
  next();
});

// Routes
app.get('/', (req, res) => {
  if (req.session.user) return res.redirect('/dashboard');
  res.redirect('/login');
});

app.get('/register', (req, res) => res.render('register'));
app.post('/register', async (req, res) => {
  try {
    const schema = Joi.object({ name: Joi.string().min(2).required(), email: Joi.string().email().required(), password: Joi.string().min(6).required() });
    const { name, email, password } = await schema.validateAsync(req.body);
    const existing = await get('SELECT id FROM users WHERE email = ?', [email]);
    if (existing) return res.status(400).render('register', { error: 'Email already registered' });
    const hash = await bcrypt.hash(password, 10);
    await run('INSERT INTO users (name, email, password_hash, role) VALUES (?,?,?,?)', [name, email, hash, 'student']);
    res.redirect('/login');
  } catch (e) {
    res.status(400).render('register', { error: e.message });
  }
});

app.get('/login', (req, res) => res.render('login'));
app.post('/login', async (req, res) => {
  const { email, password } = req.body;
  const user = await get('SELECT * FROM users WHERE email = ?', [email]);
  if (!user) return res.status(401).render('login', { error: 'Invalid email or password' });
  const ok = await bcrypt.compare(password, user.password_hash);
  if (!ok) return res.status(401).render('login', { error: 'Invalid email or password' });
  req.session.user = { id: user.id, name: user.name, email: user.email, role: user.role };
  res.redirect('/dashboard');
});

app.post('/logout', (req, res) => {
  req.session.destroy(() => res.redirect('/login'));
});

app.get('/dashboard', ensureAuth, async (req, res) => {
  if (req.session.user.role === 'admin') {
    const [students, rooms, pending] = await Promise.all([
      get('SELECT COUNT(*) as c FROM users WHERE role = "student"'),
      get('SELECT COUNT(*) as c FROM rooms'),
      get('SELECT COUNT(*) as c FROM allocations WHERE status = "pending"'),
    ]);
    return res.render('dashboard_admin', { stats: { students: students.c, rooms: rooms.c, pending: pending.c } });
  } else {
    const uid = req.session.user.id;
    const [allocs, pays, tickets] = await Promise.all([
      get('SELECT COUNT(*) as c FROM allocations WHERE student_id = ?', [uid]),
      get('SELECT COUNT(*) as c FROM payments p JOIN allocations a ON a.id=p.allocation_id WHERE a.student_id = ?', [uid]),
      get('SELECT COUNT(*) as c FROM tickets WHERE student_id = ?', [uid]),
    ]);
    return res.render('dashboard_student', { stats: { allocations: allocs.c, payments: pays.c, tickets: tickets.c } });
  }
});

// Rooms
app.get('/rooms', ensureAuth, async (req, res) => {
  const rooms = await all('SELECT *, (capacity - occupied) AS available FROM rooms ORDER BY number');
  res.render('rooms', { rooms });
});

app.post('/rooms', ensureAuth, ensureAdmin, async (req, res) => {
  const { number, type, capacity, price } = req.body;
  try {
    await run('INSERT INTO rooms (number, type, capacity, price) VALUES (?,?,?,?)', [number, type, Number(capacity), Number(price)]);
    res.redirect('/rooms');
  } catch (e) {
    res.status(400).send(e.message);
  }
});

app.post('/rooms/:id/delete', ensureAuth, ensureAdmin, async (req, res) => {
  await run('DELETE FROM rooms WHERE id = ?', [req.params.id]);
  res.redirect('/rooms');
});

// Allocations
app.post('/allocations', ensureAuth, async (req, res) => {
  const { room_id } = req.body;
  const room = await get('SELECT * FROM rooms WHERE id = ?', [room_id]);
  if (!room) return res.status(404).send('Room not found');
  if (room.occupied >= room.capacity) return res.status(400).send('Room is full');
  await run('INSERT INTO allocations (room_id, student_id, status) VALUES (?,?,?)', [room_id, req.session.user.id, 'pending']);
  res.redirect('/my/allocations');
});

app.get('/admin/allocations', ensureAuth, ensureAdmin, async (req, res) => {
  const pending = await all(`SELECT a.*, u.name as student_name, r.number as room_number
    FROM allocations a JOIN users u ON u.id=a.student_id JOIN rooms r ON r.id=a.room_id
    WHERE a.status='pending' ORDER BY a.created_at DESC`);
  res.render('admin_allocations', { pending });
});

app.post('/admin/allocations/:id/approve', ensureAuth, ensureAdmin, async (req, res) => {
  const alloc = await get('SELECT * FROM allocations WHERE id = ?', [req.params.id]);
  if (!alloc) return res.status(404).send('Not found');
  const room = await get('SELECT * FROM rooms WHERE id = ?', [alloc.room_id]);
  if (room.occupied >= room.capacity) return res.status(400).send('Room full');
  await run('UPDATE allocations SET status="active", start_date = DATE("now") WHERE id = ?', [alloc.id]);
  await run('UPDATE rooms SET occupied = occupied + 1 WHERE id = ?', [room.id]);
  res.redirect('/admin/allocations');
});

app.post('/admin/allocations/:id/reject', ensureAuth, ensureAdmin, async (req, res) => {
  await run('UPDATE allocations SET status="rejected" WHERE id = ?', [req.params.id]);
  res.redirect('/admin/allocations');
});

app.get('/my/allocations', ensureAuth, async (req, res) => {
  const rows = await all(`SELECT a.*, r.number as room_number, r.type as room_type
    FROM allocations a JOIN rooms r ON r.id=a.room_id WHERE a.student_id = ? ORDER BY a.created_at DESC`, [req.session.user.id]);
  res.render('my_allocations', { allocations: rows });
});

// Tickets
app.get('/tickets', ensureAuth, async (req, res) => {
  if (req.session.user.role === 'admin') {
    const tickets = await all(`SELECT t.*, u.name AS student_name FROM tickets t JOIN users u ON u.id=t.student_id ORDER BY t.created_at DESC`);
    return res.render('tickets', { tickets, isAdmin: true });
  }
  const tickets = await all('SELECT * FROM tickets WHERE student_id = ? ORDER BY created_at DESC', [req.session.user.id]);
  res.render('tickets', { tickets, isAdmin: false });
});

app.post('/tickets', ensureAuth, async (req, res) => {
  const { title, description } = req.body;
  await run('INSERT INTO tickets (student_id, title, description) VALUES (?,?,?)', [req.session.user.id, title, description]);
  res.redirect('/tickets');
});

app.post('/tickets/:id/:action', ensureAuth, ensureAdmin, async (req, res) => {
  const { id, action } = req.params;
  const allowed = ['open','in_progress','closed'];
  if (!allowed.includes(action)) return res.status(400).send('Bad status');
  await run('UPDATE tickets SET status=?, updated_at=CURRENT_TIMESTAMP WHERE id = ?', [action, id]);
  res.redirect('/tickets');
});

// Payments
app.get('/payments', ensureAuth, async (req, res) => {
  if (req.session.user.role === 'admin') {
    const payments = await all(`SELECT p.*, u.name AS student_name, r.number AS room_number
      FROM payments p
      JOIN allocations a ON a.id=p.allocation_id
      JOIN users u ON u.id=a.student_id
      JOIN rooms r ON r.id=a.room_id
      ORDER BY p.paid_at DESC`);
    return res.render('payments', { payments, isAdmin: true, myAllocations: [] });
  }
  const myAllocations = await all(`SELECT a.*, r.number as room_number
    FROM allocations a JOIN rooms r ON r.id=a.room_id
    WHERE a.student_id = ? AND a.status IN ('approved','active') ORDER BY a.created_at DESC`, [req.session.user.id]);
  const payments = await all(`SELECT p.*, r.number AS room_number
    FROM payments p JOIN allocations a ON a.id=p.allocation_id JOIN rooms r ON r.id=a.room_id
    WHERE a.student_id = ? ORDER BY p.paid_at DESC`, [req.session.user.id]);
  res.render('payments', { payments, isAdmin: false, myAllocations });
});

app.post('/payments', ensureAuth, async (req, res) => {
  const { allocation_id, amount, method, reference } = req.body;
  if (req.session.user.role !== 'admin') {
    // Ensure allocation belongs to the logged in student
    const row = await get('SELECT id FROM allocations WHERE id = ? AND student_id = ?', [allocation_id, req.session.user.id]);
    if (!row) return res.status(403).send('Not allowed');
  }
  try {
    await run('INSERT INTO payments (allocation_id, amount, method, reference) VALUES (?,?,?,?)', [allocation_id, Number(amount), method || null, reference || null]);
    res.redirect('/payments');
  } catch (e) {
    res.status(400).send(e.message);
  }
});

module.exports = app;
