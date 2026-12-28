const crypto = require('node:crypto');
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

const CONFLICTING_SSL_PARAMS = [
  'sslmode',
  'ssl',
  'sslcert',
  'sslkey',
  'sslrootcert',
  'sslcrl',
  'uselibpqcompat',
];

let pool = null;

/**
 * Parses and validates one or more PEM X.509 certificates from an env var or file.
 * Handles real newlines, CRLF, literal "\n"/"\r\n" escapes, outer wrapping quotes,
 * space-flattened single-line pastes, and base64-encoded PEM payloads.
 */
function normalizePemCertificates(rawInput) {
  let text = String(rawInput || '').trim();
  if (!text) return [];

  // Strip matching outer quotes often added by dashboards or shell exports
  if (
    (text.startsWith('"') && text.endsWith('"')) ||
    (text.startsWith("'") && text.endsWith("'"))
  ) {
    text = text.slice(1, -1).trim();
  }

  // Normalize escaped newlines (including double-escaped \\n) and CRLF
  text = text
    .replace(/\\\\r\\\\n/g, '\n')
    .replace(/\\\\n/g, '\n')
    .replace(/\\r\\n/g, '\n')
    .replace(/\\n/g, '\n')
    .replace(/\\r/g, '\n')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n');

  // If the value is a base64-encoded PEM string, decode it before parsing
  if (!/-----BEGIN CERTIFICATE-----/.test(text)) {
    const compact = text.replace(/\s+/g, '');
    if (compact.length > 64 && /^[A-Za-z0-9+/=]+$/.test(compact)) {
      const decoded = Buffer.from(compact, 'base64').toString('utf8');
      if (/-----BEGIN CERTIFICATE-----/.test(decoded)) {
        text = decoded.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
      }
    }
  }

  const matches = text.match(/-----BEGIN CERTIFICATE-----[\s\S]*?-----END CERTIFICATE-----/g) || [];
  const certs = [];
  for (const block of matches) {
    const body = block
      .replace(/-----BEGIN CERTIFICATE-----/g, '')
      .replace(/-----END CERTIFICATE-----/g, '')
      .replace(/\s+/g, '');
    if (!body) continue;
    const wrapped = body.match(/.{1,64}/g).join('\n');
    const pem = `-----BEGIN CERTIFICATE-----\n${wrapped}\n-----END CERTIFICATE-----\n`;
    // Strict X.509 validation — throws if truncated or malformed (never prints cert body)
    new crypto.X509Certificate(pem);
    certs.push(pem);
  }
  return certs;
}

function resolveCaCertificate() {
  const rawInline = process.env.PG_SSL_CA;
  if (rawInline && rawInline.trim()) {
    const certs = normalizePemCertificates(rawInline);
    if (certs.length === 0) {
      throw new Error(
        'PG_SSL_CA is set but contains 0 valid PEM X.509 certificates. Paste the complete prod-ca-2021.crt contents (including BEGIN/END CERTIFICATE lines) or base64-encoded PEM.'
      );
    }
    return { source: 'PG_SSL_CA', present: true, certs, certCount: certs.length };
  }

  const rawPath = process.env.PG_SSL_CA_PATH;
  if (rawPath && rawPath.trim()) {
    const resolved = path.resolve(rawPath.trim());
    if (!fs.existsSync(resolved)) {
      throw new Error(`PG_SSL_CA_PATH file not found: ${rawPath.trim()}`);
    }
    const fileText = fs.readFileSync(resolved, 'utf8');
    const certs = normalizePemCertificates(fileText);
    if (certs.length === 0) {
      throw new Error(`PG_SSL_CA_PATH (${rawPath.trim()}) contains 0 valid PEM X.509 certificates.`);
    }
    return { source: 'PG_SSL_CA_PATH', present: true, certs, certCount: certs.length };
  }

  return { source: 'none', present: false, certs: [], certCount: 0 };
}

function buildSslOption() {
  if (String(process.env.PG_SSL || 'true').toLowerCase() === 'false') {
    return { ssl: false, caMeta: { source: 'disabled', present: false, certCount: 0 } };
  }
  const rejectUnauthorized = String(process.env.PG_SSL_REJECT_UNAUTHORIZED || 'true').toLowerCase() !== 'false';
  const caMeta = resolveCaCertificate();
  const ssl = {
    rejectUnauthorized,
    minVersion: 'TLSv1.2',
  };
  if (caMeta.certCount > 0) {
    ssl.ca = caMeta.certCount === 1 ? caMeta.certs[0] : caMeta.certs;
  }
  return {
    ssl,
    caMeta: {
      source: caMeta.source,
      present: caMeta.present,
      certCount: caMeta.certCount,
      rejectUnauthorized,
      minVersion: ssl.minVersion,
    },
  };
}

function stripConflictingSslParams(connectionString) {
  let effectiveUrl = connectionString;
  const stripped = [];
  try {
    const u = new URL(connectionString);
    for (const key of CONFLICTING_SSL_PARAMS) {
      if (u.searchParams.has(key)) {
        u.searchParams.delete(key);
        stripped.push(key);
      }
    }
    effectiveUrl = u.toString();
  } catch {
    // Leave connection string untouched if URL parsing fails
  }
  return { effectiveUrl, stripped };
}

function getPool() {
  if (!pool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error('DATABASE_URL environment variable is required for PostgreSQL mode.');
    }
    const { ssl, caMeta } = buildSslOption();
    let effectiveUrl = connectionString;
    let stripped = [];
    if (ssl !== false) {
      const cleaned = stripConflictingSslParams(connectionString);
      effectiveUrl = cleaned.effectiveUrl;
      stripped = cleaned.stripped;
    }

    // Safe diagnostic log: NEVER prints DATABASE_URL, passwords, or certificate contents
    if (ssl === false) {
      console.log('[PG TLS] enabled=false');
    } else {
      console.log(
        `[PG TLS] source=${caMeta.source} present=${caMeta.present} certCount=${caMeta.certCount} rejectUnauthorized=${caMeta.rejectUnauthorized} minVersion=${caMeta.minVersion} strippedUrlSslParams=${stripped.length > 0 ? stripped.join(',') : 'none'}`
      );
      if (!caMeta.present) {
        console.warn(
          '[PG TLS] No custom CA configured (PG_SSL_CA unset). Supabase Pooler requires the official prod-ca-2021.crt PEM in PG_SSL_CA for strict TLS.'
        );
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
  resolveCaCertificate,
  normalizePemCertificates,
  stripConflictingSslParams,
  translateSqlToPg,
  query,
  queryOne,
  queryAll,
  run,
  transaction,
  closePool,
};
