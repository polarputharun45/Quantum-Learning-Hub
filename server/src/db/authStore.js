const crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');
const config = require('../config');
const { isPostgres } = require('./connection');
const pg = require('./pgAdapter');

let sqliteAuthDb = null;

function getSqliteAuthDb() {
  if (!sqliteAuthDb) {
    sqliteAuthDb = new DatabaseSync(config.AUTH_DB_PATH);
    sqliteAuthDb.exec('PRAGMA journal_mode = WAL;');
    sqliteAuthDb.exec('PRAGMA busy_timeout = 5000;');
    sqliteAuthDb.exec(`
      CREATE TABLE IF NOT EXISTS user_auth_state (
        user_id INTEGER PRIMARY KEY,
        email_verified INTEGER NOT NULL DEFAULT 0,
        email_verified_at TEXT,
        token_version INTEGER NOT NULL DEFAULT 0,
        password_changed_at TEXT
      );

      CREATE TABLE IF NOT EXISTS verification_tokens (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        email TEXT NOT NULL,
        token_hash TEXT NOT NULL UNIQUE,
        otp_hash TEXT NOT NULL,
        attempts INTEGER NOT NULL DEFAULT 0,
        max_attempts INTEGER NOT NULL DEFAULT 5,
        expires_at INTEGER NOT NULL,
        used_at INTEGER,
        created_at INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_vt_user ON verification_tokens(user_id);
      CREATE INDEX IF NOT EXISTS idx_vt_email ON verification_tokens(email);

      CREATE TABLE IF NOT EXISTS password_reset_tokens (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        email TEXT NOT NULL,
        token_hash TEXT NOT NULL UNIQUE,
        otp_hash TEXT NOT NULL,
        attempts INTEGER NOT NULL DEFAULT 0,
        max_attempts INTEGER NOT NULL DEFAULT 5,
        expires_at INTEGER NOT NULL,
        used_at INTEGER,
        created_at INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_prt_user ON password_reset_tokens(user_id);
      CREATE INDEX IF NOT EXISTS idx_prt_email ON password_reset_tokens(email);
    `);
  }
  return sqliteAuthDb;
}

async function aGet(sql, params = []) {
  if (isPostgres()) return pg.queryOne(sql, params);
  return getSqliteAuthDb().prepare(sql).get(...params.map((p) => (typeof p === 'boolean' ? (p ? 1 : 0) : p)));
}

async function aRun(sql, params = []) {
  if (isPostgres()) return pg.run(sql, params);
  const r = getSqliteAuthDb().prepare(sql).run(...params.map((p) => (typeof p === 'boolean' ? (p ? 1 : 0) : p)));
  return { rowCount: Number(r.changes) || 0, changes: Number(r.changes) || 0 };
}

function hashSecret(purpose, raw) {
  return crypto.createHash('sha256').update(`${purpose}:${String(raw)}`).digest('hex');
}

function hashOtp(purpose, userId, otp) {
  return crypto.createHash('sha256').update(`${purpose}:${userId}:${String(otp).trim()}`).digest('hex');
}

function timingEqualHex(a, b) {
  if (!a || !b || a.length !== b.length) return false;
  return crypto.timingSafeEqual(Buffer.from(a, 'hex'), Buffer.from(b, 'hex'));
}

async function getAuthState(userId) {
  const row = await aGet(`SELECT * FROM user_auth_state WHERE user_id = ?`, [Number(userId)]);
  if (!row) {
    return { user_id: Number(userId), email_verified: true, email_verified_at: null, token_version: 0 };
  }
  return {
    user_id: Number(row.user_id),
    email_verified: Boolean(row.email_verified),
    email_verified_at: row.email_verified_at,
    token_version: Number(row.token_version) || 0,
  };
}

async function getTokenVersion(userId) {
  const st = await getAuthState(userId);
  return st.token_version;
}

async function initNewUserAuthState(userId) {
  await aRun(
    `INSERT INTO user_auth_state (user_id, email_verified, token_version)
     VALUES (?, ?, 0)
     ON CONFLICT(user_id) DO NOTHING`,
    [Number(userId), false]
  );
}

async function markEmailVerified(userId) {
  await aRun(
    `INSERT INTO user_auth_state (user_id, email_verified, email_verified_at, token_version)
     VALUES (?, ?, datetime('now'), 0)
     ON CONFLICT(user_id) DO UPDATE SET
       email_verified = ?,
       email_verified_at = datetime('now')`,
    [Number(userId), true, true]
  );
}

async function bumpTokenVersion(userId) {
  await aRun(
    `INSERT INTO user_auth_state (user_id, email_verified, token_version, password_changed_at)
     VALUES (?, ?, 1, datetime('now'))
     ON CONFLICT(user_id) DO UPDATE SET
       token_version = user_auth_state.token_version + 1,
       password_changed_at = datetime('now')`,
    [Number(userId), true]
  );
}

async function issueToken(table, purpose, userId, email, ttlMinutes) {
  const now = Date.now();
  const expiresAt = now + ttlMinutes * 60 * 1000;
  const rawToken = crypto.randomBytes(32).toString('hex');
  const otp = String(crypto.randomInt(100000, 1000000));
  const tokenHash = hashSecret(purpose, rawToken);
  const otpHash = hashOtp(purpose, userId, otp);

  await aRun(`UPDATE ${table} SET used_at = ? WHERE user_id = ? AND used_at IS NULL`, [now, Number(userId)]);
  await aRun(
    `INSERT INTO ${table} (user_id, email, token_hash, otp_hash, attempts, max_attempts, expires_at, created_at)
     VALUES (?, ?, ?, ?, 0, 5, ?, ?)`,
    [Number(userId), String(email).toLowerCase(), tokenHash, otpHash, expiresAt, now]
  );

  return { rawToken, otp, expiresAt };
}

async function consumeByLinkToken(table, purpose, rawToken) {
  const now = Date.now();
  const tokenHash = hashSecret(purpose, rawToken);
  const row = await aGet(`SELECT * FROM ${table} WHERE token_hash = ?`, [tokenHash]);
  if (!row) return { ok: false, reason: 'Invalid verification link or token.' };
  if (row.used_at !== null) return { ok: false, reason: 'This link or token has already been used.' };
  if (Number(row.expires_at) <= now) return { ok: false, reason: 'This link or token has expired. Please request a new one.' };

  const upd = await aRun(`UPDATE ${table} SET used_at = ? WHERE id = ? AND used_at IS NULL AND expires_at > ?`, [now, Number(row.id), now]);
  if (!upd.changes) return { ok: false, reason: 'This link or token is no longer valid.' };

  return { ok: true, userId: Number(row.user_id), email: row.email };
}

async function consumeByOtp(table, purpose, userId, otp) {
  const now = Date.now();
  const row = await aGet(`SELECT * FROM ${table} WHERE user_id = ? AND used_at IS NULL ORDER BY id DESC LIMIT 1`, [Number(userId)]);
  if (!row) return { ok: false, reason: 'No active code found. Please request a new code.' };
  if (Number(row.expires_at) <= now) {
    await aRun(`UPDATE ${table} SET used_at = ? WHERE id = ?`, [now, Number(row.id)]);
    return { ok: false, reason: 'This code has expired. Please request a new one.' };
  }
  if (Number(row.attempts) >= Number(row.max_attempts)) {
    await aRun(`UPDATE ${table} SET used_at = ? WHERE id = ?`, [now, Number(row.id)]);
    return { ok: false, reason: 'Too many invalid attempts. Please request a new code.' };
  }

  const expected = hashOtp(purpose, row.user_id, otp);
  if (!timingEqualHex(row.otp_hash, expected)) {
    await aRun(`UPDATE ${table} SET attempts = attempts + 1 WHERE id = ?`, [Number(row.id)]);
    return { ok: false, reason: 'Invalid verification code.' };
  }

  const upd = await aRun(`UPDATE ${table} SET used_at = ? WHERE id = ? AND used_at IS NULL AND expires_at > ?`, [now, Number(row.id), now]);
  if (!upd.changes) return { ok: false, reason: 'This code is no longer valid.' };

  return { ok: true, userId: Number(row.user_id), email: row.email };
}

module.exports = {
  getAuthState,
  getTokenVersion,
  initNewUserAuthState,
  markEmailVerified,
  bumpTokenVersion,
  issueEmailVerificationToken: (userId, email) =>
    issueToken('verification_tokens', 'verify_email', userId, email, config.EMAIL_TOKEN_TTL_MIN),
  consumeEmailVerificationByToken: (rawToken) =>
    consumeByLinkToken('verification_tokens', 'verify_email', rawToken),
  consumeEmailVerificationByOtp: (userId, otp) =>
    consumeByOtp('verification_tokens', 'verify_email', userId, otp),
  issuePasswordResetToken: (userId, email) =>
    issueToken('password_reset_tokens', 'reset_password', userId, email, config.RESET_TOKEN_TTL_MIN),
  consumePasswordResetByToken: (rawToken) =>
    consumeByLinkToken('password_reset_tokens', 'reset_password', rawToken),
  consumePasswordResetByOtp: (userId, otp) =>
    consumeByOtp('password_reset_tokens', 'reset_password', userId, otp),
};
