const fs = require('node:fs');
const path = require('node:path');
const { Pool, types } = require('pg');

// Parse BIGINT (OID 20) as JS Number when safely within MAX_SAFE_INTEGER
types.setTypeParser(20, (val) => {
  if (val === null) return null;
  const n = Number(val);
  return Number.isSafeInteger(n) ? n : val;
});

let pool = null;

function resolveCaCertificate() {
  if (process.env.PG_SSL_CA && process.env.PG_SSL_CA.trim()) {
    // Support both raw multi-line PEM and single-line \n-escaped env values (e.g. Render/Vercel)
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
    // Strip ?sslmode=... from connectionString when explicit ssl object is supplied
    // so pg never lets query-string sslmode silently override our CA + rejectUnauthorized config.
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
 * Safely translates SQLite positional `?` placeholders and common idioms into PostgreSQL syntax
 * without modifying string literals.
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

  out = out.replace(/datetime\s*\(\s*'now'\s*,\s*'-(\d+)\s+days'\s*\)/gi, "NOW() - INTERVAL '$1 days'");
  out = out.replace(/datetime\s*\(\s*'now'\s*\)/gi, 'NOW()');
  if (/^\s*INSERT\s+OR\s+IGNORE\s+INTO\s+/i.test(out)) {
    out = out.replace(/^\s*INSERT\s+OR\s+IGNORE\s+INTO\s+/i, 'INSERT INTO ');
    if (!/ON\s+CONFLICT/i.test(out)) {
      out = out.replace(/;\s*$/, '') + ' ON CONFLICT DO NOTHING';
    }
  }
  return out;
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
  transaction,
  closePool,
};
