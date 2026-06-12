const express = require('express');
const router = express.Router();
const requireAuth = require('../middleware/auth');
const { getDB } = require('../db');

const BASE_SELECT = `
  SELECT p.*,
         o.name  AS organization_name,
         u.name  AS owner_name,
         na.next_activity_at,
         na.next_activity_type,
         na.next_activity_title
  FROM persons p
  LEFT JOIN organizations o             ON o.id = p.organization_id
  LEFT JOIN users u                     ON u.id = p.owner_id
  LEFT JOIN next_activity_per_person na ON na.person_id = p.id
`;

// GET /api/persons
router.get('/', requireAuth, (req, res) => {
  const isAdmin = req.user.is_admin;
  const sql = BASE_SELECT
    + (isAdmin ? '' : ' WHERE p.owner_id = ?')
    + ' ORDER BY p.name';
  const rows = isAdmin
    ? getDB().prepare(sql).all()
    : getDB().prepare(sql).all(req.user.id);
  res.json(rows);
});

// GET /api/persons/:id
router.get('/:id', requireAuth, (req, res) => {
  const isAdmin = req.user.is_admin;
  const sql = BASE_SELECT + ' WHERE p.id = ?' + (isAdmin ? '' : ' AND p.owner_id = ?');
  const person = isAdmin
    ? getDB().prepare(sql).get(req.params.id)
    : getDB().prepare(sql).get(req.params.id, req.user.id);
  if (!person) return res.status(404).json({ error: 'No encontrado' });
  res.json(person);
});

// POST /api/persons
router.post('/', requireAuth, (req, res) => {
  const { name, organization_id, email, phone, avatar_url } = req.body;
  if (!name) return res.status(400).json({ error: 'name es obligatorio' });
  const result = getDB().prepare(
    'INSERT INTO persons (name, organization_id, email, phone, owner_id, avatar_url) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(name, organization_id || null, email || null, phone || null, req.user.id, avatar_url || null);
  res.status(201).json({ id: Number(result.lastInsertRowid) });
});

// PUT /api/persons/:id
router.put('/:id', requireAuth, (req, res) => {
  const { name, organization_id, email, phone, avatar_url } = req.body;
  const isAdmin = req.user.is_admin;
  const ownerCheck = isAdmin ? '' : ' AND owner_id = ?';
  const params = [
    name || null, organization_id || null, email || null,
    phone || null, avatar_url || null,
    req.params.id,
    ...(isAdmin ? [] : [req.user.id]),
  ];
  getDB().prepare(`
    UPDATE persons
    SET name            = COALESCE(?, name),
        organization_id = COALESCE(?, organization_id),
        email           = COALESCE(?, email),
        phone           = COALESCE(?, phone),
        avatar_url      = COALESCE(?, avatar_url),
        updated_at      = CURRENT_TIMESTAMP
    WHERE id = ?${ownerCheck}
  `).run(...params);
  res.json({ ok: true });
});

// DELETE /api/persons/:id
router.delete('/:id', requireAuth, (req, res) => {
  const isAdmin = req.user.is_admin;
  const ownerCheck = isAdmin ? '' : ' AND owner_id = ?';
  const params = isAdmin ? [req.params.id] : [req.params.id, req.user.id];
  getDB().prepare(`DELETE FROM persons WHERE id = ?${ownerCheck}`).run(...params);
  res.json({ ok: true });
});

module.exports = router;
