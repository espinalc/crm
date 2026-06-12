const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { getDB } = require('../db');

function signAccess(user) {
  return jwt.sign(
    { id: user.id, email: user.email, is_admin: user.is_admin ?? 0 },
    process.env.JWT_SECRET,
    { expiresIn: '15m' }
  );
}

// POST /api/auth/register — solo funciona si no existe ningún usuario (primer admin)
router.post('/register', (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ error: 'name, email y password son obligatorios' });
  }

  const db = getDB();
  const { n } = db.prepare('SELECT COUNT(*) as n FROM users').get();
  if (n > 0) {
    return res.status(403).json({ error: 'El registro público está deshabilitado. Contacta con el administrador.' });
  }

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email.toLowerCase());
  if (existing) return res.status(409).json({ error: 'Email ya registrado' });

  const password_hash = bcrypt.hashSync(password, 10);
  const result = db.prepare(
    'INSERT INTO users (name, email, password_hash, is_admin) VALUES (?, ?, ?, 1)'
  ).run(name, email.toLowerCase(), password_hash);

  res.status(201).json({ id: Number(result.lastInsertRowid) });
});

// POST /api/auth/login
router.post('/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'email y password son obligatorios' });
  }

  const db = getDB();
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email.toLowerCase());
  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    return res.status(401).json({ error: 'Credenciales incorrectas' });
  }

  const access_token = signAccess(user);

  const refresh = crypto.randomBytes(40).toString('hex');
  const refresh_hash = crypto.createHash('sha256').update(refresh).digest('hex');
  const expires = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

  db.prepare(
    'INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES (?, ?, ?)'
  ).run(user.id, refresh_hash, expires);

  const { password_hash, ...safeUser } = user;
  res.json({ access_token, refresh_token: refresh, user: safeUser });
});

// POST /api/auth/refresh
router.post('/refresh', (req, res) => {
  const { refresh_token } = req.body;
  if (!refresh_token) return res.status(400).json({ error: 'refresh_token es obligatorio' });

  const db = getDB();
  const hash = crypto.createHash('sha256').update(refresh_token).digest('hex');
  const record = db.prepare(
    'SELECT * FROM refresh_tokens WHERE token_hash = ? AND expires_at > CURRENT_TIMESTAMP'
  ).get(hash);

  if (!record) return res.status(401).json({ error: 'Token inválido o expirado' });

  const user = db.prepare('SELECT id, name, email, is_admin, avatar_url FROM users WHERE id = ?').get(record.user_id);
  res.json({ access_token: signAccess(user) });
});

// POST /api/auth/logout
router.post('/logout', (req, res) => {
  const { refresh_token } = req.body;
  if (refresh_token) {
    const hash = crypto.createHash('sha256').update(refresh_token).digest('hex');
    getDB().prepare('DELETE FROM refresh_tokens WHERE token_hash = ?').run(hash);
  }
  res.json({ ok: true });
});

// POST /api/auth/forgot-password
router.post('/forgot-password', (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ error: 'email es obligatorio' });

  const db = getDB();
  const user = db.prepare('SELECT id FROM users WHERE email = ?').get(email.toLowerCase());

  if (!user) return res.json({ ok: true });

  const token = crypto.randomBytes(32).toString('hex');
  const hash = crypto.createHash('sha256').update(token).digest('hex');
  const expires = new Date(Date.now() + 60 * 60 * 1000).toISOString();

  db.prepare('DELETE FROM password_reset_tokens WHERE user_id = ?').run(user.id);
  db.prepare(
    'INSERT INTO password_reset_tokens (user_id, token_hash, expires_at) VALUES (?, ?, ?)'
  ).run(user.id, hash, expires);

  console.log(`[DEV] Token de reset para ${email}: ${token}`);
  res.json({ ok: true });
});

// POST /api/auth/reset-password
router.post('/reset-password', (req, res) => {
  const { token, password } = req.body;
  if (!token || !password) return res.status(400).json({ error: 'token y password son obligatorios' });

  const db = getDB();
  const hash = crypto.createHash('sha256').update(token).digest('hex');
  const record = db.prepare(
    'SELECT * FROM password_reset_tokens WHERE token_hash = ? AND expires_at > CURRENT_TIMESTAMP AND used = 0'
  ).get(hash);

  if (!record) return res.status(400).json({ error: 'Token inválido o expirado' });

  const password_hash = bcrypt.hashSync(password, 10);
  db.prepare('UPDATE users SET password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
    .run(password_hash, record.user_id);
  db.prepare('UPDATE password_reset_tokens SET used = 1 WHERE id = ?').run(record.id);

  res.json({ ok: true });
});

module.exports = router;
