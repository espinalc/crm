const express = require('express');
const router = express.Router();
const requireAuth = require('../middleware/auth');
const { getDB } = require('../db');

// GET /api/activities?from=&to=&person_id=&organization_id=
router.get('/', requireAuth, (req, res) => {
  const { from, to, person_id, organization_id, owner_id } = req.query;
  const isAdmin = req.user.is_admin;
  const db = getDB();

  let query = `
    SELECT a.*,
           p.name AS person_name,
           o.name AS organization_name,
           u.name AS owner_name
    FROM activities a
    LEFT JOIN persons      p ON p.id = a.person_id
    LEFT JOIN organizations o ON o.id = a.organization_id
    LEFT JOIN users        u ON u.id = a.owner_id
    WHERE 1=1
  `;
  const params = [];

  if (!isAdmin)                  { query += ' AND a.owner_id = ?';             params.push(req.user.id); }
  else if (isAdmin && owner_id)  { query += ' AND a.owner_id = ?';             params.push(owner_id); }
  if (from)                      { query += ' AND DATE(a.scheduled_at) >= ?';  params.push(from); }
  if (to)                        { query += ' AND DATE(a.scheduled_at) <= ?';  params.push(to); }
  if (person_id)                 { query += ' AND a.person_id = ?';            params.push(person_id); }
  if (organization_id)           { query += ' AND a.organization_id = ?';      params.push(organization_id); }

  query += ' ORDER BY a.scheduled_at';
  res.json(db.prepare(query).all(...params));
});

// GET /api/activities/:id
router.get('/:id', requireAuth, (req, res) => {
  const isAdmin = req.user.is_admin;
  const ownerCheck = isAdmin ? '' : ' AND a.owner_id = ?';
  const params = isAdmin ? [req.params.id] : [req.params.id, req.user.id];
  const activity = getDB().prepare(`
    SELECT a.*,
           p.name AS person_name,
           o.name AS organization_name,
           u.name AS owner_name
    FROM activities a
    LEFT JOIN persons      p ON p.id = a.person_id
    LEFT JOIN organizations o ON o.id = a.organization_id
    LEFT JOIN users        u ON u.id = a.owner_id
    WHERE a.id = ?${ownerCheck}
  `).get(...params);
  if (!activity) return res.status(404).json({ error: 'No encontrado' });
  res.json(activity);
});

// POST /api/activities
router.post('/', requireAuth, (req, res) => {
  const { type, title, description, scheduled_at, duration_minutes, person_id, organization_id, color } = req.body;
  if (!type || !scheduled_at) {
    return res.status(400).json({ error: 'type y scheduled_at son obligatorios' });
  }
  const result = getDB().prepare(`
    INSERT INTO activities
      (type, title, description, scheduled_at, duration_minutes, person_id, organization_id, owner_id, color)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    type, title || null, description || null, scheduled_at,
    duration_minutes || 30, person_id || null, organization_id || null,
    req.user.id, color || 'blue'
  );
  res.status(201).json({ id: Number(result.lastInsertRowid) });
});

// PUT /api/activities/:id
router.put('/:id', requireAuth, (req, res) => {
  const { type, title, description, scheduled_at, duration_minutes, status, person_id, organization_id, color } = req.body;
  const isAdmin = req.user.is_admin;
  const ownerCheck = isAdmin ? '' : ' AND owner_id = ?';
  const params = [
    type || null, title || null, description || null, scheduled_at || null,
    duration_minutes || null, status || null, person_id || null,
    organization_id || null, color || null,
    req.params.id,
    ...(isAdmin ? [] : [req.user.id]),
  ];
  getDB().prepare(`
    UPDATE activities
    SET type             = COALESCE(?, type),
        title            = COALESCE(?, title),
        description      = COALESCE(?, description),
        scheduled_at     = COALESCE(?, scheduled_at),
        duration_minutes = COALESCE(?, duration_minutes),
        status           = COALESCE(?, status),
        person_id        = COALESCE(?, person_id),
        organization_id  = COALESCE(?, organization_id),
        color            = COALESCE(?, color),
        updated_at       = CURRENT_TIMESTAMP
    WHERE id = ?${ownerCheck}
  `).run(...params);
  res.json({ ok: true });
});

// DELETE /api/activities/:id
router.delete('/:id', requireAuth, (req, res) => {
  const isAdmin = req.user.is_admin;
  const ownerCheck = isAdmin ? '' : ' AND owner_id = ?';
  const params = isAdmin ? [req.params.id] : [req.params.id, req.user.id];
  getDB().prepare(`DELETE FROM activities WHERE id = ?${ownerCheck}`).run(...params);
  res.json({ ok: true });
});

module.exports = router;
