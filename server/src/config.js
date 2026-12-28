const path = require('node:path');
const crypto = require('node:crypto');
const fs = require('node:fs');

const ROOT = path.resolve(__dirname, '..', '..');
const DATA_DIR = path.join(ROOT, 'server', 'data');
const UPLOAD_DIR = path.join(ROOT, 'server', 'uploads');
const CLIENT_DIST = path.join(ROOT, 'client', 'dist');

if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

// Persist a generated dev secret so sessions survive restarts in local mode.
// In production, JWT_SECRET must be supplied explicitly via environment variables.
const SECRET_FILE = path.join(DATA_DIR, '.jwt_secret');
function getJwtSecret() {
  if (process.env.JWT_SECRET && process.env.JWT_SECRET.length >= 16) {
    return process.env.JWT_SECRET;
  }
  if ((process.env.NODE_ENV || 'development') === 'production') {
    throw new Error('JWT_SECRET environment variable (min 16 chars) is required in production.');
  }
  if (fs.existsSync(SECRET_FILE)) {
    return fs.readFileSync(SECRET_FILE, 'utf8').trim();
  }
  const secret = crypto.randomBytes(48).toString('hex');
  fs.writeFileSync(SECRET_FILE, secret, { mode: 0o600 });
  return secret;
}

module.exports = {
  PORT: Number(process.env.PORT) || 4000,
  NODE_ENV: process.env.NODE_ENV || 'development',
  CLIENT_ORIGIN: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  JWT_SECRET: getJwtSecret(),
  JWT_EXPIRES_SEC: 60 * 60 * 24 * 7, // 7 days
  DB_PATH: process.env.DB_PATH || path.join(DATA_DIR, 'quantum_hub.db'),
  AUTH_DB_PATH: process.env.AUTH_DB_PATH || path.join(DATA_DIR, 'auth_security.db'),
  APP_URL: (process.env.APP_URL || process.env.CLIENT_ORIGIN || 'http://localhost:4000').replace(/\/+$/, ''),
  UPLOAD_DIR,
  CLIENT_DIST,
  SMTP_HOST: process.env.SMTP_HOST || '',
  SMTP_PORT: Number(process.env.SMTP_PORT) || 587,
  SMTP_SECURE: String(process.env.SMTP_SECURE || '').toLowerCase() === 'true',
  SMTP_USER: process.env.SMTP_USER || '',
  SMTP_PASS: process.env.SMTP_PASS || '',
  SMTP_FROM: process.env.SMTP_FROM || '',
  EMAIL_TOKEN_TTL_MIN: Math.max(5, Number(process.env.EMAIL_TOKEN_TTL_MIN) || 15),
  RESET_TOKEN_TTL_MIN: Math.max(5, Number(process.env.RESET_TOKEN_TTL_MIN) || 15),
  MAX_FILE_SIZE_BYTES: 10 * 1024 * 1024, // 10 MB per file
  MAX_FILES_PER_SUBMISSION: 8,
  ALLOWED_MIME_TYPES: new Set([
    'application/pdf',
    'image/jpeg',
    'image/png',
    'image/jpg',
  ]),
  ALLOWED_EXTENSIONS: new Set(['.pdf', '.jpg', '.jpeg', '.png']),
  PYTHON_BIN: process.env.PYTHON_BIN || 'python',
  SANDBOX_TIMEOUT_MS: 5000,
  SANDBOX_MAX_OUTPUT: 32 * 1024,
  BOOTSTRAP_ADMIN_EMAIL: process.env.ADMIN_EMAIL || 'admin@klu.ac.in',
  BOOTSTRAP_ADMIN_PASSWORD: process.env.ADMIN_PASSWORD || '',
  BOOTSTRAP_FACULTY_EMAIL: process.env.FACULTY_EMAIL || 'faculty@klu.ac.in',
  BOOTSTRAP_FACULTY_PASSWORD: process.env.FACULTY_PASSWORD || '',
  BOOTSTRAP_STUDENT_EMAIL: process.env.STUDENT_EMAIL || 'student@klu.ac.in',
  BOOTSTRAP_STUDENT_PASSWORD: process.env.STUDENT_PASSWORD || '',
};
