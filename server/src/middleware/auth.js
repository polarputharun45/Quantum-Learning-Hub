const { verifyToken } = require('../utils/security');
const db = require('../db/connection');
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

async function loadUser(userId) {
  const row = await db.get(
    `SELECT u.id, u.full_name, u.email, u.register_number, u.department,
            u.is_active, u.theme_preference, u.xp_points, u.last_login_at, u.created_at,
            r.name AS role
     FROM users u
     JOIN roles r ON r.id = u.role_id
     WHERE u.id = ?`,
    [Number(userId)]
  );
  if (!row) return undefined;
  const authState = await getAuthState(row.id);
  return { ...row, is_active: Boolean(row.is_active), email_verified: authState.email_verified };
}

async function requireAuth(req, res, next) {
  try {
    const token = extractToken(req);
    if (!token) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    const payload = verifyToken(token);
    if (!payload || !payload.sub) {
      return res.status(401).json({ error: 'Invalid or expired session token.' });
    }
    const authState = await getAuthState(payload.sub);
    const tokenVersion = Number(payload.tv) || 0;
    if (tokenVersion !== authState.token_version) {
      return res.status(401).json({ error: 'Session invalidated. Please sign in again.' });
    }
    const user = await loadUser(payload.sub);
    if (!user || !user.is_active) {
      return res.status(401).json({ error: 'Account inactive or not found.' });
    }
    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

async function optionalAuth(req, _res, next) {
  try {
    const token = extractToken(req);
    if (token) {
      const payload = verifyToken(token);
      if (payload && payload.sub) {
        const authState = await getAuthState(payload.sub);
        const tokenVersion = Number(payload.tv) || 0;
        if (tokenVersion === authState.token_version) {
          const user = await loadUser(payload.sub);
          if (user && user.is_active) req.user = user;
        }
      }
    }
    next();
  } catch (err) {
    next(err);
  }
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
