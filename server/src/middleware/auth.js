const { verifyToken } = require('../utils/security');
const { getDb } = require('../db/connection');
const { getAuthState } = require('../db/authStore');

function extractToken(req) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  if (req.cookies && req.cookies.qlh_token) {
    return req.cookies.qlh_token;
  }
  return null;
}

function loadUser(userId) {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT u.id, u.full_name, u.email, u.register_number, u.department,
              u.is_active, u.theme_preference, u.xp_points, u.last_login_at, u.created_at,
              r.name AS role
       FROM users u
       JOIN roles r ON r.id = u.role_id
       WHERE u.id = ?`
    )
    .get(userId);
  if (!row) return undefined;
  const authState = getAuthState(row.id);
  return { ...row, email_verified: authState.email_verified };
}

function requireAuth(req, res, next) {
  const token = extractToken(req);
  if (!token) {
    return res.status(401).json({ error: 'Authentication required.' });
  }
  const payload = verifyToken(token);
  if (!payload || !payload.sub) {
    return res.status(401).json({ error: 'Invalid or expired session token.' });
  }
  const authState = getAuthState(payload.sub);
  const tokenVersion = Number(payload.tv) || 0;
  if (tokenVersion !== authState.token_version) {
    return res.status(401).json({ error: 'Session invalidated. Please sign in again.' });
  }
  const user = loadUser(payload.sub);
  if (!user || !user.is_active) {
    return res.status(401).json({ error: 'Account inactive or not found.' });
  }
  req.user = user;
  next();
}

function optionalAuth(req, res, next) {
  const token = extractToken(req);
  if (token) {
    const payload = verifyToken(token);
    if (payload && payload.sub) {
      const authState = getAuthState(payload.sub);
      const tokenVersion = Number(payload.tv) || 0;
      if (tokenVersion === authState.token_version) {
        const user = loadUser(payload.sub);
        if (user && user.is_active) req.user = user;
      }
    }
  }
  next();
}

function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Forbidden: insufficient permissions.' });
    }
    next();
  };
}

module.exports = { requireAuth, optionalAuth, requireRole, loadUser };
