const { DatabaseSync } = require('node:sqlite');
const { DB_PATH } = require('../config');
const pg = require('./pgAdapter');

let sqliteInstance = null;

function isPostgres() {
  return String(process.env.DB_ENGINE || 'sqlite').toLowerCase() === 'postgres';
}

function getDb() {
  if (isPostgres()) {
    throw new Error('getDb() synchronous SQLite handle called while DB_ENGINE=postgres! Use async db.get/all/run/transaction instead.');
  }
  if (!sqliteInstance) {
    sqliteInstance = new DatabaseSync(DB_PATH);
    sqliteInstance.exec('PRAGMA journal_mode = WAL;');
    sqliteInstance.exec('PRAGMA foreign_keys = ON;');
    sqliteInstance.exec('PRAGMA busy_timeout = 5000;');
  }
  return sqliteInstance;
}

function normalizeSqliteParams(params) {
  return params.map((p) => (typeof p === 'boolean' ? (p ? 1 : 0) : p));
}

function makeSqliteRunner(db) {
  return {
    get: async (sql, params = []) => db.prepare(sql).get(...normalizeSqliteParams(params)),
    all: async (sql, params = []) => db.prepare(sql).all(...normalizeSqliteParams(params)),
    run: async (sql, params = []) => {
      const r = db.prepare(sql).run(...normalizeSqliteParams(params));
      return {
        rowCount: Number(r.changes) || 0,
        changes: Number(r.changes) || 0,
        rows: [],
        lastInsertRowid: r.lastInsertRowid !== undefined ? Number(r.lastInsertRowid) : undefined,
      };
    },
    exec: async (sql) => db.exec(sql),
  };
}

function makePgRunner(client = null) {
  return {
    get: (sql, params = []) => pg.queryOne(sql, params, client),
    all: (sql, params = []) => pg.queryAll(sql, params, client),
    run: (sql, params = []) => pg.run(sql, params, client),
    exec: (sql) => pg.query(sql, [], client),
  };
}

async function get(sql, params = []) {
  return isPostgres() ? pg.queryOne(sql, params) : makeSqliteRunner(getDb()).get(sql, params);
}

async function all(sql, params = []) {
  return isPostgres() ? pg.queryAll(sql, params) : makeSqliteRunner(getDb()).all(sql, params);
}

async function run(sql, params = []) {
  return isPostgres() ? pg.run(sql, params) : makeSqliteRunner(getDb()).run(sql, params);
}

async function exec(sql) {
  return isPostgres() ? pg.query(sql, []) : makeSqliteRunner(getDb()).exec(sql);
}

async function transaction(fn) {
  if (isPostgres()) {
    return pg.transaction(async (client) => fn(makePgRunner(client)));
  }
  const db = getDb();
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = await fn(makeSqliteRunner(db));
    db.exec('COMMIT');
    return result;
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

async function ping() {
  if (isPostgres()) {
    const row = await pg.queryOne('SELECT 1 AS ok');
    return Boolean(row && row.ok === 1);
  }
  const row = getDb().prepare('SELECT 1 AS ok').get();
  return Boolean(row && row.ok === 1);
}

async function closeDb() {
  if (isPostgres()) {
    await pg.closePool();
  }
  if (sqliteInstance) {
    sqliteInstance.close();
    sqliteInstance = null;
  }
}

module.exports = {
  isPostgres,
  getDb,
  get,
  all,
  run,
  exec,
  transaction,
  ping,
  closeDb,
};
