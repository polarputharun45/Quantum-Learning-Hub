const fs = require('node:fs');
const path = require('node:path');
const { Pool, types } = require('pg');

// Parse BIGINT (OID 20) as JS Number when safely within MAX_SAFE_INTEGER
types.setTypeParser(20, (val) => {
  if (val === null) return null;
  const n = Number(val);
  return Number.isSafeInteger(n) ? n : val;
});

// Parse NUMERIC (OID 1700) as JS Number so ROUND(AVG(...), 2) matches SQLite JSON shape
types.setTypeParser(1700, (val) => {
  if (val === null) return null;
  const n = Number(val);
  return Number.isFinite(n) ? n : val;
});

const BOOL_COLS =
  'is_active|is_published|is_verified|is_correct|allow_reattempt|is_enabled|completed|is_hidden|is_current|allow_adaptive|email_verified';

let pool = null;

function resolveCaCertificate() {
  if (process.env.PG_SSL_CA && process.env.PG_SSL_CA.trim()) {
    return process.env.PG_SSL_CA.replace(/\\n/g, '\n');
  }
  if (process.env.PG_SSL_CA_PATH && process.env.PG_SSL_CA_PATH.trim()) {
    const resolved = path.resolve(process.env.PG_SSL_CA_PATH.trim());
    if (!fs.existsSync(resolved)) {
      throw new Error(`PG_SSL_CA_PATH file not found: ${process.env.PG_SSL_CA_PATH}`);
    }
    return fs.readFileSync(resolved, 'utf8');
  }
  return undefined;
}

function buildSslOption() {
  if (String(process.env.PG_SSL || 'true').toLowerCase() === 'false') return false;
  const rejectUnauthorized = String(process.env.PG_SSL_REJECT_UNAUTHORIZED || 'true').toLowerCase() !== 'false';
  const ssl = {
    rejectUnauthorized,
    minVersion: 'TLSv1.2',
  };
  const ca = resolveCaCertificate();
  if (ca) ssl.ca = ca;
  return ssl;
}

function getPool() {
  if (!pool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error('DATABASE_URL environment variable is required for PostgreSQL mode.');
    }
    const ssl = buildSslOption();
    let effectiveUrl = connectionString;
    if (ssl !== false) {
      try {
        const u = new URL(connectionString);
        u.searchParams.delete('sslmode');
        effectiveUrl = u.toString();
      } catch {
        // Leave as-is if URL parser rejects non-standard format
      }
    }
    pool = new Pool({
      connectionString: effectiveUrl,
      max: Math.max(1, Number(process.env.PG_POOL_MAX) || 10),
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 15000,
      ssl,
    });
  }
  return pool;
}

/**
 * Safely translates SQLite positional `?` placeholders and SQLite idioms into PostgreSQL syntax
 * without modifying single-quoted string literals.
 */
function translateSqlToPg(sql) {
  let out = '';
  let paramIdx = 1;
  let inSingle = false;
  for (let i = 0; i < sql.length; i++) {
    const ch = sql[i];
    if (ch === "'") {
      if (inSingle && sql[i + 1] === "'") {
        out += "''";
        i++;
        continue;
      }
      inSingle = !inSingle;
      out += ch;
    } else if (ch === '?' && !inSingle) {
      out += `$${paramIdx++}`;
    } else {
      out += ch;
    }
  }

  // Timestamps & date helpers
  out = out.replace(/datetime\s*\(\s*'now'\s*,\s*'-(\d+)\s+days'\s*\)/gi, "NOW() - INTERVAL '$1 days'");
  out = out.replace(/datetime\s*\(\s*'now'\s*\)/gi, 'NOW()');
  out = out.replace(/substr\s*\(\s*([a-zA-Z0-9_."]+)\s*,\s*1\s*,\s*10\s*\)/gi, "TO_CHAR($1 AT TIME ZONE 'UTC', 'YYYY-MM-DD')");

  // Integer-boolean literals in SQL -> PostgreSQL BOOLEAN
  out = out.replace(new RegExp(`\\b((?:[a-zA-Z_][a-zA-Z0-9_]*\\.)?(?:${BOOL_COLS}))\\s*=\\s*1\\b`, 'gi'), '$1 = TRUE');
  out = out.replace(new RegExp(`\\b((?:[a-zA-Z_][a-zA-Z0-9_]*\\.)?(?:${BOOL_COLS}))\\s*=\\s*0\\b`, 'gi'), '$1 = FALSE');
  out = out.replace(new RegExp(`\\b((?:[a-zA-Z_][a-zA-Z0-9_]*\\.)?(?:${BOOL_COLS}))\\s*!=\\s*1\\b`, 'gi'), '$1 != TRUE');
  out = out.replace(new RegExp(`\\b((?:[a-zA-Z_][a-zA-Z0-9_]*\\.)?(?:${BOOL_COLS}))\\s*!=\\s*0\\b`, 'gi'), '$1 != FALSE');

  // ROUND(expr, N) -> ROUND((expr)::numeric, N) since PG lacks ROUND(double precision, int)
  out = wrapRoundWithNumeric(out);

  // SQLite INSERT OR IGNORE -> ON CONFLICT DO NOTHING
  if (/^\s*INSERT\s+OR\s+IGNORE\s+INTO\s+/i.test(out)) {
    out = out.replace(/^\s*INSERT\s+OR\s+IGNORE\s+INTO\s+/i, 'INSERT INTO ');
    if (!/ON\s+CONFLICT/i.test(out)) {
      out = out.replace(/;\s*$/, '') + ' ON CONFLICT DO NOTHING';
    }
  }

  return out;
}

function wrapRoundWithNumeric(sql) {
  let result = '';
  let i = 0;
  while (i < sql.length) {
    const rest = sql.slice(i);
    const m = rest.match(/\bROUND\s*\(/i);
    if (!m) {
      result += rest;
      break;
    }
    const start = i + m.index;
    result += sql.slice(i, start);
    const openIdx = sql.indexOf('(', start);
    let depth = 0;
    let commaIdx = -1;
    let closeIdx = -1;
    let inStr = false;
    for (let j = openIdx; j < sql.length; j++) {
      const c = sql[j];
      if (c === "'") {
        if (inStr && sql[j + 1] === "'") { j++; continue; }
        inStr = !inStr;
      } else if (!inStr) {
        if (c === '(') depth++;
        else if (c === ')') {
          depth--;
          if (depth === 0) { closeIdx = j; break; }
        } else if (c === ',' && depth === 1 && commaIdx === -1) {
          commaIdx = j;
        }
      }
    }
    if (closeIdx === -1 || commaIdx === -1) {
      result += sql.slice(start, openIdx + 1);
      i = openIdx + 1;
      continue;
    }
    const firstArg = sql.slice(openIdx + 1, commaIdx).trim();
    const secondArg = sql.slice(commaIdx + 1, closeIdx).trim();
    const wrappedFirst = firstArg.endsWith('::numeric') ? firstArg : `(${wrapRoundWithNumeric(firstArg)})::numeric`;
    result += `ROUND(${wrappedFirst}, ${secondArg})`;
    i = closeIdx + 1;
  }
  return result;
}

function needsReturningId(sql) {
  const trimmed = sql.trim();
  if (!/^INSERT\s+/i.test(trimmed)) return false;
  if (/\bRETURNING\b/i.test(trimmed)) return false;
  // Don't append RETURNING id on user_auth_state (PK is user_id)
  if (/INTO\s+(?:public\.)?"?user_auth_state"?\b/i.test(trimmed)) return false;
  return true;
}

async function query(sql, params = [], client = null) {
  const executor = client || getPool();
  return executor.query(translateSqlToPg(sql), params);
}

async function queryOne(sql, params = [], client = null) {
  const res = await query(sql, params, client);
  return res.rows[0] || undefined;
}

async function queryAll(sql, params = [], client = null) {
  const res = await query(sql, params, client);
  return res.rows;
}

async function run(sql, params = [], client = null) {
  const translated = translateSqlToPg(sql);
  const finalSql = needsReturningId(translated) ? `${translated.replace(/;\s*$/, '')} RETURNING id` : translated;
  const executor = client || getPool();
  const res = await executor.query(finalSql, params);
  return {
    rowCount: res.rowCount || 0,
    changes: res.rowCount || 0,
    rows: res.rows || [],
    lastInsertRowid: res.rows && res.rows[0] && res.rows[0].id !== undefined ? Number(res.rows[0].id) : undefined,
  };
}

async function transaction(fn) {
  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function closePool() {
  if (pool) {
    await pool.end();
    pool = null;
  }
}

module.exports = {
  getPool,
  buildSslOption,
  translateSqlToPg,
  query,
  queryOne,
  queryAll,
  run,
  transaction,
  closePool,
};
