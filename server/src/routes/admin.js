const express = require('express');
const db = require('../db/connection');
const { requireAuth, requireRole } = require('../middleware/auth');
const { hashPassword, isValidEmail, sanitizeText, logAudit } = require('../utils/security');

const router = express.Router();

router.use(requireAuth, requireRole('admin'));

router.get('/users', async (_req, res) => {
  const users = await db.all(
    `SELECT u.id, u.full_name, u.email, u.register_number, u.department, u.is_active,
            u.xp_points, u.last_login_at, u.created_at, r.name AS role
     FROM users u JOIN roles r ON r.id = u.role_id
     ORDER BY u.id ASC`
  );
  res.json({ users: users.map((u) => ({ ...u, is_active: Boolean(u.is_active) })) });
});

router.post('/users', async (req, res) => {
  const fullName = sanitizeText(req.body.full_name, 120);
  const email = sanitizeText(req.body.email, 160).toLowerCase();
  const password = String(req.body.password || '');
  const roleName = ['student', 'faculty', 'admin'].includes(req.body.role) ? req.body.role : 'student';

  if (!fullName || !isValidEmail(email) || password.length < 6) {
    return res.status(400).json({ error: 'Valid name, email, and password (6+ chars) are required.' });
  }

  const existing = await db.get(`SELECT id FROM users WHERE LOWER(email) = LOWER(?)`, [email]);
  if (existing) return res.status(409).json({ error: 'Email already exists.' });

  const newId = await db.transaction(async (tx) => {
    const roleRow = await tx.get(`SELECT id FROM roles WHERE name = ?`, [roleName]);
    const r = await tx.run(
      `INSERT INTO users (full_name, email, password_hash, role_id, register_number, department)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        fullName,
        email,
        hashPassword(password),
        roleRow.id,
        sanitizeText(req.body.register_number || '', 40) || null,
        sanitizeText(req.body.department || 'Computer Science & Engineering', 100),
      ]
    );
    const course = await tx.get(`SELECT id FROM courses WHERE code = 'CSE218'`);
    if (course) {
      await tx.run(`INSERT OR IGNORE INTO enrollments (user_id, course_id, status) VALUES (?, ?, 'active')`, [
        r.lastInsertRowid,
        course.id,
      ]);
    }
    return r.lastInsertRowid;
  });

  logAudit(req.user.id, 'ADMIN_CREATE_USER', 'user', newId, { email, role: roleName }, req);
  res.status(201).json({ id: newId });
});

router.patch('/users/:id', async (req, res) => {
  const targetId = Number(req.params.id);
  const user = await db.get(`SELECT * FROM users WHERE id = ?`, [targetId]);
  if (!user) return res.status(404).json({ error: 'User not found.' });

  let roleId = user.role_id;
  if (req.body.role && ['student', 'faculty', 'admin'].includes(req.body.role)) {
    const rr = await db.get(`SELECT id FROM roles WHERE name = ?`, [req.body.role]);
    roleId = rr.id;
  }
  const isActive = req.body.is_active !== undefined ? Boolean(req.body.is_active) : Boolean(user.is_active);

  if (targetId === req.user.id && !isActive) {
    return res.status(400).json({ error: 'You cannot deactivate your own admin account.' });
  }

  await db.run(`UPDATE users SET role_id = ?, is_active = ?, updated_at = datetime('now') WHERE id = ?`, [
    roleId,
    isActive,
    targetId,
  ]);
  logAudit(req.user.id, 'ADMIN_UPDATE_USER', 'user', targetId, { role: req.body.role, is_active: isActive }, req);
  res.json({ ok: true });
});

router.get('/audit-logs', async (_req, res) => {
  const logs = await db.all(
    `SELECT al.*, u.full_name AS actor_name, u.email AS actor_email
     FROM audit_logs al LEFT JOIN users u ON u.id = al.actor_id
     ORDER BY al.id DESC LIMIT 100`
  );
  res.json({ logs });
});

module.exports = router;
