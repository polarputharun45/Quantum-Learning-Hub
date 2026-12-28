/**
 * Read-only PostgreSQL <-> SQLite Migration Parity Verifier
 *
 * Usage:
 *   node --env-file=.env server/scripts/verify-postgres-migration.js --backup-dir=backups/pre_supabase_...
 */
const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const { getPool, closePool } = require('../src/db/pgAdapter');

function parseArg(name) {
  const hit = process.argv.find((a) => a.startsWith(`--${name}=`));
  return hit ? hit.slice(name.length + 3) : null;
}

async function main() {
  const backupDir = parseArg('backup-dir');
  if (!backupDir) throw new Error('Provide --backup-dir=<path>.');
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required.');

  const mainDb = new DatabaseSync(path.join(backupDir, 'quantum_hub.backup.db'), { readOnly: true });
  const authDb = new DatabaseSync(path.join(backupDir, 'auth_security.backup.db'), { readOnly: true });

  const pool = getPool();

  try {
    const tables = [
      ...mainDb.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all().map((t) => ({ db: mainDb, name: t.name })),
      ...authDb.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all().map((t) => ({ db: authDb, name: t.name })),
    ];

    const mismatches = [];
    for (const t of tables) {
      const srcCnt = t.db.prepare(`SELECT COUNT(*) AS c FROM "${t.name}"`).get().c;
      const dstCnt = (await pool.query(`SELECT COUNT(*)::int AS c FROM public."${t.name}"`)).rows[0].c;
      if (srcCnt !== dstCnt) mismatches.push({ table: t.name, sqlite: srcCnt, postgres: dstCnt });
    }

    const pgTables = (await pool.query(`SELECT COUNT(*)::int AS c FROM information_schema.tables WHERE table_schema='public' AND table_type='BASE TABLE'`)).rows[0].c;
    const pgIndexes = (await pool.query(`SELECT COUNT(*)::int AS c FROM pg_indexes WHERE schemaname='public' AND indexname LIKE 'idx_%'`)).rows[0].c;
    const rlsEnabled = (await pool.query(`SELECT COUNT(*)::int AS c FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relkind='r' AND c.relrowsecurity=true`)).rows[0].c;

    // Verify auth password_hash & token_version parity (NO plaintext values printed!)
    const srcUsers = mainDb.prepare(`SELECT id, password_hash FROM users ORDER BY id`).all();
    const dstUsers = (await pool.query(`SELECT id::int, password_hash FROM public.users ORDER BY id`)).rows;
    const pwParity = srcUsers.length === dstUsers.length && srcUsers.every((u, i) => u.id === dstUsers[i].id && u.password_hash === dstUsers[i].password_hash);

    const srcAuth = authDb.prepare(`SELECT user_id, email_verified, token_version FROM user_auth_state ORDER BY user_id`).all();
    const dstAuth = (await pool.query(`SELECT user_id::int, email_verified, token_version FROM public.user_auth_state ORDER BY user_id`)).rows;
    const authParity = srcAuth.length === dstAuth.length && srcAuth.every((a, i) => a.user_id === dstAuth[i].user_id && Boolean(a.email_verified) === dstAuth[i].email_verified && a.token_version === dstAuth[i].token_version);

    console.log(JSON.stringify({
      pgTables,
      pgExplicitIndexes: pgIndexes,
      rlsEnabledTables: rlsEnabled,
      rowCountMismatches: mismatches,
      passwordHashParity: pwParity,
      authStateParity: authParity,
    }, null, 2));

    if (mismatches.length || !pwParity || !authParity || pgTables < 48 || pgIndexes < 32 || rlsEnabled < 48) {
      process.exitCode = 1;
    }
  } finally {
    await closePool();
    mainDb.close();
    authDb.close();
  }
}

main().catch((err) => {
  console.error('[VERIFY ERROR]', err.message);
  process.exit(1);
});
