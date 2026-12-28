const express = require('express');
const { getDb } = require('../db/connection');
const { requireAuth, requireRole } = require('../middleware/auth');
const { hashPassword, isValidEmail, sanitizeText, logAudit } = require('../utils/security');

const router = express.Router();

router.use(requireAuth, requireRole('admin'));

// List all users
router.get('/users', (_req, res) => {
  const db = getDb();
  const users = db
    .prepare(
      `SELECT u.id, u.full_name, u.email, u.register_number, u.department, u.is_active,
              u.xp_points, u.last_login_at, u.created_at, r.name AS role
       FROM users u JOIN roles r ON r.id = u.role_id
       ORDER BY u.id ASC`
    )
    .all();
  res.json({ users });
});

// Create a user (student / faculty / admin)
router.post('/users', (req, res) => {
  const fullName = sanitizeText(req.body.full_name, 120);
  const email = sanitizeText(req.body.email, 160).toLowerCase();
  const password = String(req.body.password || '');
  const roleName = ['student', 'faculty', 'admin'].includes(req.body.role) ? req.body.role : 'student';

  if (!fullName || !isValidEmail(email) || password.length < 6) {
    return res.status(400).json({ error: 'Valid name, email, and password (6+ chars) are required.' });
  }

  const db = getDb();
  const existing = db.prepare(`SELECT id FROM users WHERE email = ?`).get(email);
  if (existing) return res.status(409).json({ error: 'Email already exists.' });

  const roleId = db.prepare(`SELECT id FROM roles WHERE name = ?`).get(roleName).id;
  const r = db
    .prepare(
      `INSERT INTO users (full_name, email, password_hash, role_id, register_number, department)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
    .run(
      fullName,
      email,
      hashPassword(password),
      roleId,
      sanitizeText(req.body.register_number || '', 40) || null,
      sanitizeText(req.body.department || 'Computer Science & Engineering', 100)
    );

  const course = db.prepare(`SELECT id FROM courses WHERE code = 'CSE218'`).get();
  if (course) {
    db.prepare(`INSERT OR IGNORE INTO enrollments (user_id, course_id, status) VALUES (?, ?, 'active')`).run(
      r.lastInsertRowid,
      course.id
    );
  }

  logAudit(req.user.id, 'ADMIN_CREATE_USER', 'user', r.lastInsertRowid, { email, role: roleName }, req);
  res.status(201).json({ id: r.lastInsertRowid });
});

// Update user role / active status
router.patch('/users/:id', (req, res) => {
  const targetId = Number(req.params.id);
  const db = getDb();
  const user = db.prepare(`SELECT * FROM users WHERE id = ?`).get(targetId);
  if (!user) return res.status(404).json({ error: 'User not found.' });

  let roleId = user.role_id;
  if (req.body.role && ['student', 'faculty', 'admin'].includes(req.body.role)) {
    roleId = db.prepare(`SELECT id FROM roles WHERE name = ?`).get(req.body.role).id;
  }
  const isActive = req.body.is_active !== undefined ? (req.body.is_active ? 1 : 0) : user.is_active;

  if (targetId === req.user.id && !isActive) {
    return res.status(400).json({ error: 'You cannot deactivate your own admin account.' });
  }

  db.prepare(`UPDATE users SET role_id = ?, is_active = ?, updated_at = datetime('now') WHERE id = ?`).run(
    roleId,
    isActive,
    targetId
  );
  logAudit(req.user.id, 'ADMIN_UPDATE_USER', 'user', targetId, { role: req.body.role, is_active: Boolean(isActive) }, req);
  res.json({ ok: true });
});

// Audit logs
router.get('/audit-logs', (_req, res) => {
  const db = getDb();
  const logs = db
    .prepare(
      `SELECT al.*, u.full_name AS actor_name, u.email AS actor_email
       FROM audit_logs al LEFT JOIN users u ON u.id = al.actor_id
       ORDER BY al.id DESC LIMIT 100`
    )
    .all();
  res.json({ logs });
});

module.exports = router;
