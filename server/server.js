// server/server.js
// Express backend for NEON•RAW — serves API and built client SPA.
// Stores data in ./data as .raw JSON files (atomic writes).
// Creates a protected moderator admin automatically on first run.

const express = require('express');
const fs = require('fs').promises;
const path = require('path');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const cors = require('cors');
require('dotenv').config();

const PORT = process.env.PORT || 4000;
const JWT_SECRET = process.env.JWT_SECRET || 'neonraw_default_secret_change_me';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '8h';

const APP_ROOT = path.join(__dirname, '..');
const DATA_DIR = path.join(APP_ROOT, 'data');
const USERS_FILE = path.join(DATA_DIR, 'users.raw');
const NUMBERS_FILE = path.join(DATA_DIR, 'numbers.raw');

// static client dist path
const CLIENT_DIST = path.join(APP_ROOT, 'client', 'dist');

const app = express();
app.use(express.json());
app.use(cors());

// Utility: ensure data dir exists
async function ensureDataDir() {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
  } catch (err) {
    console.error('Failed to create data dir', err);
    throw err;
  }
}

async function readRaw(filePath, defaultData = []) {
  try {
    const content = await fs.readFile(filePath, 'utf8');
    return JSON.parse(content);
  } catch (err) {
    return defaultData;
  }
}

async function writeRawAtomic(filePath, data) {
  const tmpPath = filePath + '.tmp';
  await fs.writeFile(tmpPath, JSON.stringify(data, null, 2), { encoding: 'utf8' });
  await fs.rename(tmpPath, filePath);
}

// Initialize: create moderator if missing
async function initialize() {
  await ensureDataDir();

  const users = await readRaw(USERS_FILE, []);
  if (!users.some(u => u.username === 'moderator')) {
    const hashed = await bcrypt.hash('ChangeMe123!', 12);
    const moderator = {
      id: uuidv4(),
      username: 'moderator',
      passwordHash: hashed,
      role: 'admin',
      createdBy: 'system',
      createdAt: Date.now()
    };
    users.push(moderator);
    await writeRawAtomic(USERS_FILE, users);
    console.log('Created default moderator account: moderator / ChangeMe123!');
  }

  const numbers = await readRaw(NUMBERS_FILE, []);
  if (!Array.isArray(numbers)) {
    await writeRawAtomic(NUMBERS_FILE, []);
  }
}

// Auth helpers
function signToken(user) {
  return jwt.sign({ id: user.id, username: user.username, role: user.role }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

async function findUserByUsername(username) {
  const users = await readRaw(USERS_FILE, []);
  return users.find(u => u.username === username);
}

async function findUserById(id) {
  const users = await readRaw(USERS_FILE, []);
  return users.find(u => u.id === id);
}

async function authMiddleware(req, res, next) {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) return res.status(401).json({ error: 'Unauthorized' });
  const token = auth.slice(7);
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.user = payload;
    return next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid token' });
  }
}

function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') return res.status(403).json({ error: 'admin only' });
  next();
}

// API

app.get('/api/health', (req, res) => res.json({ ok: true }));

app.post('/api/login', async (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) return res.status(400).json({ error: 'username & password required' });
  const user = await findUserByUsername(username);
  if (!user) return res.status(401).json({ error: 'invalid credentials' });
  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) return res.status(401).json({ error: 'invalid credentials' });
  const token = signToken(user);
  res.json({ token, user: { id: user.id, username: user.username, role: user.role } });
});

// Admin add user
app.post('/api/admin/add-user', authMiddleware, requireAdmin, async (req, res) => {
  const { username, password, role } = req.body || {};
  if (!username || !password || !role) return res.status(400).json({ error: 'username, password, role required' });
  if (!['user', 'admin'].includes(role)) return res.status(400).json({ error: 'invalid role' });
  if (!/^[a-zA-Z0-9._-]{3,40}$/.test(username)) return res.status(400).json({ error: 'invalid username' });
  const users = await readRaw(USERS_FILE, []);
  if (users.some(u => u.username === username)) return res.status(400).json({ error: 'exists' });
  const hash = await bcrypt.hash(password, 12);
  const newUser = {
    id: uuidv4(),
    username,
    passwordHash: hash,
    role,
    createdBy: req.user.username,
    createdAt: Date.now()
  };
  users.push(newUser);
  await writeRawAtomic(USERS_FILE, users);
  res.json({ ok: true, user: { id: newUser.id, username: newUser.username, role: newUser.role } });
});

// Admin list users
app.get('/api/admin/users', authMiddleware, requireAdmin, async (req, res) => {
  const users = await readRaw(USERS_FILE, []);
  const safe = users.map(u => ({ id: u.id, username: u.username, role: u.role, createdBy: u.createdBy, createdAt: u.createdAt }));
  res.json(safe);
});

// Admin delete user
app.post('/api/admin/delete-user', authMiddleware, requireAdmin, async (req, res) => {
  const { id } = req.body || {};
  if (!id) return res.status(400).json({ error: 'id required' });
  const users = await readRaw(USERS_FILE, []);
  const user = users.find(u => u.id === id);
  if (!user) return res.status(404).json({ error: 'not found' });
  if (user.username === 'moderator') return res.status(403).json({ error: 'cannot delete moderator' });
  if (user.id === req.user.id) return res.status(403).json({ error: 'cannot delete yourself' });
  const filtered = users.filter(u => u.id !== id);
  await writeRawAtomic(USERS_FILE, filtered);
  res.json({ ok: true });
});

// Admin add number
app.post('/api/admin/add-number', authMiddleware, requireAdmin, async (req, res) => {
  const { value, label } = req.body || {};
  if (!value) return res.status(400).json({ error: 'value required' });
  const numbers = await readRaw(NUMBERS_FILE, []);
  const entry = {
    id: uuidv4(),
    value: String(value).trim(),
    label: label ? String(label).trim() : '',
    createdBy: req.user.username,
    createdAt: Date.now()
  };
  numbers.push(entry);
  await writeRawAtomic(NUMBERS_FILE, numbers);
  res.json({ ok: true, entry });
});

// Authenticated list numbers
app.get('/api/numbers', authMiddleware, async (req, res) => {
  const numbers = await readRaw(NUMBERS_FILE, []);
  res.json(numbers);
});

// Get me
app.get('/api/me', authMiddleware, async (req, res) => {
  const user = await findUserById(req.user.id);
  if (!user) return res.status(404).json({ error: 'user not found' });
  res.json({ id: user.id, username: user.username, role: user.role });
});

// Change password
app.post('/api/change-password', authMiddleware, async (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  if (!currentPassword || !newPassword) return res.status(400).json({ error: 'current and new required' });
  const users = await readRaw(USERS_FILE, []);
  const idx = users.findIndex(u => u.id === req.user.id);
  if (idx === -1) return res.status(404).json({ error: 'user not found' });
  const ok = await bcrypt.compare(currentPassword, users[idx].passwordHash);
  if (!ok) return res.status(403).json({ error: 'current incorrect' });
  if (newPassword.length < 6) return res.status(400).json({ error: 'password too short' });
  users[idx].passwordHash = await bcrypt.hash(newPassword, 12);
  await writeRawAtomic(USERS_FILE, users);
  res.json({ ok: true });
});

// Serve built client
if (require('fs').existsSync(CLIENT_DIST)) {
  app.use(express.static(CLIENT_DIST));
  app.get('*', (req, res) => {
    res.sendFile(path.join(CLIENT_DIST, 'index.html'));
  });
} else {
  app.get('/', (req, res) => {
    res.send('Client not built. When using Docker Compose the client is built into the image.');
  });
}

// Start server after initialize
initialize().then(() => {
  app.listen(PORT, () => {
    console.log(`NEON•RAW server listening on http://0.0.0.0:${PORT}`);
  });
}).catch(err => {
  console.error('Initialization failed:', err);
  process.exit(1);
});