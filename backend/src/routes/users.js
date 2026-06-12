const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const requireAuth = require('../middleware/auth');
const { getDB } = require('../db');

const SAFE_SELECT = 'SELECT id, name, email, is_admin, avatar_url, created_at FROM users';

function requireAdmin(req, res, next) {
  if (!req.user.is_admin) return res.status(403).json({ error: 'Acceso denegado' });
  next();
}

// GET /api/users/me
router.get('/me', requireAuth, (req, res) => {
  const user = getDB().prepare(`${SAFE_SELECT} WHERE id = ?`).get(req.user.id);
  if (!user) return res.status(404).json({ error: 'Usuario no encontrado' });
  res.json(user);
});

// PUT /api/users/me
router.put('/me', requireAuth, (req, res) => {
  const { name, email, password, avatar_url } = req.body;
  const db = getDB();

  if (password) {
    db.prepare('UPDATE users SET password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
      .run(bcrypt.hashSync(password, 10), req.user.id);
  }

  db.prepare(`
    UPDATE users
    SET name       = COALESCE(?, name),
        email      = COALESCE(?, email),
        avatar_url = COALESCE(?, avatar_url),
        updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(name || null, email ? email.toLowerCase() : null, avatar_url || null, req.user.id);

  res.json(db.prepare(`${SAFE_SELECT} WHERE id = ?`).get(req.user.id));
});

// GET /api/users  — solo admin
router.get('/', requireAuth, requireAdmin, (req, res) => {
  res.json(getDB().prepare(`${SAFE_SELECT} ORDER BY name`).all());
});

// POST /api/users  — solo admin crea usuarios
router.post('/', requireAuth, requireAdmin, (req, res) => {
  const { name, email, password, is_admin } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ error: 'name, email y password son obligatorios' });
  }
  const db = getDB();
  try {
    const result = db.prepare(
      'INSERT INTO users (name, email, password_hash, is_admin) VALUES (?, ?, ?, ?)'
    ).run(name, email.toLowerCase(), bcrypt.hashSync(password, 10), is_admin ? 1 : 0);
    res.status(201).json(db.prepare(`${SAFE_SELECT} WHERE id = ?`).get(Number(result.lastInsertRowid)));
  } catch (e) {
    if (e.message.includes('UNIQUE')) return res.status(409).json({ error: 'El email ya está en uso' });
    throw e;
  }
});

// PUT /api/users/:id  — solo admin (cambiar nombre, rol, contraseña)
router.put('/:id', requireAuth, requireAdmin, (req, res) => {
  const { name, email, is_admin, password } = req.body;
  const db = getDB();
  if (password) {
    db.prepare('UPDATE users SET password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
      .run(bcrypt.hashSync(password, 10), req.params.id);
  }
  db.prepare(`
    UPDATE users
    SET name       = COALESCE(?, name),
        email      = COALESCE(?, email),
        is_admin   = COALESCE(?, is_admin),
        updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(name || null, email ? email.toLowerCase() : null, is_admin !== undefined ? (is_admin ? 1 : 0) : null, req.params.id);
  res.json(db.prepare(`${SAFE_SELECT} WHERE id = ?`).get(req.params.id));
});

// DELETE /api/users/:id  — solo admin, no puede eliminarse a sí mismo
router.delete('/:id', requireAuth, requireAdmin, (req, res) => {
  if (Number(req.params.id) === req.user.id) {
    return res.status(400).json({ error: 'No puedes eliminarte a ti mismo' });
  }
  getDB().prepare('DELETE FROM users WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

module.exports = router;
