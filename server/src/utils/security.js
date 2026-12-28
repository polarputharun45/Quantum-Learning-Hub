const crypto = require('node:crypto');
const { JWT_SECRET, JWT_EXPIRES_SEC } = require('../config');
const { run } = require('../db/connection');

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  if (!stored || typeof stored !== 'string' || !stored.includes(':')) return false;
  const [salt, keyHex] = stored.split(':');
  const derived = crypto.scryptSync(String(password), salt, 64);
  const storedBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

function b64urlEncode(input) {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function b64urlDecode(str) {
  let s = str.replace(/-/g, '+').replace(/_/g, '/');
  while (s.length % 4) s += '=';
  return Buffer.from(s, 'base64').toString('utf8');
}

function signToken(payload) {
  const header = b64urlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const now = Math.floor(Date.now() / 1000);
  const body = b64urlEncode(
    JSON.stringify({ ...payload, iat: now, exp: now + JWT_EXPIRES_SEC })
  );
  const data = `${header}.${body}`;
  const sig = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(data)
    .digest('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
  return `${data}.${sig}`;
}

function verifyToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, body, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(`${header}.${body}`)
    .digest('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(b64urlDecode(body));
    if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

function logAudit(actorId, action, entityType, entityId = null, details = {}, req = null) {
  run(
    `INSERT INTO audit_logs (actor_id, action, entity_type, entity_id, details_json, ip_address)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      actorId || null,
      action,
      entityType,
      entityId !== null ? String(entityId) : null,
      JSON.stringify(details || {}),
      req ? req.ip || req.socket?.remoteAddress || null : null,
    ]
  ).catch(() => {
    // Do not break business flow if audit insert fails
  });
}

function logActivity(userId, activityType, description, unitId = null, topicId = null, metadata = {}) {
  run(
    `INSERT INTO learning_activity (user_id, unit_id, topic_id, activity_type, description, metadata_json)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [userId, unitId, topicId, activityType, description, JSON.stringify(metadata || {})]
  ).catch(() => {
    // Ignore non-critical activity log errors
  });
}

function isValidEmail(email) {
  return typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

const COLLEGE_EMAIL_REGEX = /^[A-Za-z0-9._%+-]+@klu\.ac\.in$/i;

function isValidCollegeEmail(email) {
  if (!isValidEmail(email)) return false;
  return COLLEGE_EMAIL_REGEX.test(email.trim());
}

const STUDENT_ID_REGEX = /^(9923|9924|9925|9926)[0-9]{7}$/;

function isValidStudentId(rawId) {
  if (typeof rawId !== 'string') return false;
  return STUDENT_ID_REGEX.test(rawId);
}

function buildFacultyId(rawName) {
  if (typeof rawName !== 'string') return { valid: false, error: 'Faculty name is required.' };
  const trimmed = rawName.trim();
  if (!trimmed) return { valid: false, error: 'Faculty name is required.' };
  if (!/^[A-Za-z ]+$/.test(trimmed)) {
    return { valid: false, error: 'Faculty name may contain only alphabetic characters and spaces (no numbers or special characters).' };
  }
  const letters = trimmed.replace(/\s+/g, '').toUpperCase();
  if (letters.length < 1 || letters.length > 15) {
    return { valid: false, error: 'Faculty name portion must contain between 1 and 15 alphabetic characters.' };
  }
  return { valid: true, letters, facultyId: `CSE${letters}` };
}

function validateStrongPassword(password) {
  if (typeof password !== 'string') return { valid: false, error: 'Password is required.' };
  if (password.length < 8) return { valid: false, error: 'Password must be at least 8 characters long.' };
  if (!/[A-Z]/.test(password)) return { valid: false, error: 'Password must include at least one uppercase letter.' };
  if (!/[a-z]/.test(password)) return { valid: false, error: 'Password must include at least one lowercase letter.' };
  if (!/[0-9]/.test(password)) return { valid: false, error: 'Password must include at least one number.' };
  if (!/[^A-Za-z0-9]/.test(password)) return { valid: false, error: 'Password must include at least one special character.' };
  return { valid: true };
}

function maskStudentId(id) {
  if (!id || typeof id !== 'string') return '••••';
  const clean = id.trim();
  if (clean.length <= 6) return '••••';
  return `${clean.slice(0, 4)}${'*'.repeat(Math.max(3, clean.length - 7))}${clean.slice(-3)}`;
}

function sanitizeText(value, maxLen = 5000) {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function safeJsonParse(str, fallback = []) {
  if (str === null || str === undefined || str === '') return fallback;
  if (typeof str === 'object') return str;
  try {
    return JSON.parse(str);
  } catch {
    return fallback;
  }
}

module.exports = {
  hashPassword,
  verifyPassword,
  signToken,
  verifyToken,
  logAudit,
  logActivity,
  isValidEmail,
  isValidCollegeEmail,
  STUDENT_ID_REGEX,
  isValidStudentId,
  buildFacultyId,
  validateStrongPassword,
  maskStudentId,
  sanitizeText,
  safeJsonParse,
};
