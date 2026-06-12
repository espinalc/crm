const express = require('express');
const router = express.Router();
const requireAuth = require('../middleware/auth');
const { getDB } = require('../db');

const BASE_SELECT = `
  SELECT o.*,
         u.name                         AS owner_name,
         COALESCE(pc.persons_count, 0)  AS persons_count,
         na.next_activity_at,
         na.next_activity_type,
         na.next_activity_title
  FROM organizations o
  LEFT JOIN users u                             ON u.id  = o.owner_id
  LEFT JOIN persons_count_per_organization pc   ON pc.organization_id = o.id
  LEFT JOIN next_activity_per_organization  na  ON na.organization_id = o.id
`;

// GET /api/organizations
router.get('/', requireAuth, (req, res) => {
  const isAdmin = req.user.is_admin;
  const sql = BASE_SELECT
    + (isAdmin ? '' : ' WHERE o.owner_id = ?')
    + ' ORDER BY o.name';
  const rows = isAdmin
    ? getDB().prepare(sql).all()
    : getDB().prepare(sql).all(req.user.id);
  res.json(rows);
});

// GET /api/organizations/:id
router.get('/:id', requireAuth, (req, res) => {
  const isAdmin = req.user.is_admin;
  const sql = BASE_SELECT + ' WHERE o.id = ?' + (isAdmin ? '' : ' AND o.owner_id = ?');
  const org = isAdmin
    ? getDB().prepare(sql).get(req.params.id)
    : getDB().prepare(sql).get(req.params.id, req.user.id);
  if (!org) return res.status(404).json({ error: 'No encontrado' });
  res.json(org);
});

// POST /api/organizations
router.post('/', requireAuth, (req, res) => {
  const { name, address } = req.body;
  if (!name) return res.status(400).json({ error: 'name es obligatorio' });
  const result = getDB().prepare(
    'INSERT INTO organizations (name, address, owner_id) VALUES (?, ?, ?)'
  ).run(name, address || null, req.user.id);
  res.status(201).json({ id: Number(result.lastInsertRowid) });
});

// PUT /api/organizations/:id
router.put('/:id', requireAuth, (req, res) => {
  const { name, address } = req.body;
  const isAdmin = req.user.is_admin;
  const ownerCheck = isAdmin ? '' : ' AND owner_id = ?';
  const params = [name || null, address || null, req.params.id, ...(isAdmin ? [] : [req.user.id])];
  getDB().prepare(`
    UPDATE organizations
    SET name       = COALESCE(?, name),
        address    = COALESCE(?, address),
        updated_at = CURRENT_TIMESTAMP
    WHERE id = ?${ownerCheck}
  `).run(...params);
  res.json({ ok: true });
});

// DELETE /api/organizations/:id
router.delete('/:id', requireAuth, (req, res) => {
  const isAdmin = req.user.is_admin;
  const ownerCheck = isAdmin ? '' : ' AND owner_id = ?';
  const params = isAdmin ? [req.params.id] : [req.params.id, req.user.id];
  getDB().prepare(`DELETE FROM organizations WHERE id = ?${ownerCheck}`).run(...params);
  res.json({ ok: true });
});

module.exports = router;
