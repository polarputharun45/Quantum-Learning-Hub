/**
 * Safe, transactional SQLite -> Supabase PostgreSQL Migration Script
 *
 * Usage (ONLY when DATABASE_URL is configured in .env or environment):
 *   node --env-file=.env server/scripts/migrate-sqlite-to-postgres.js --backup-dir=backups/pre_supabase_...
 *   node server/scripts/migrate-sqlite-to-postgres.js --backup-dir=backups/pre_supabase_... --dry-run
 *
 * Safety guarantees:
 *   - NEVER drops, truncates, or overwrites existing PostgreSQL data.
 *   - STOPS immediately if any target table already contains rows.
 *   - Imports all 48 tables (45 quantum_hub.db + 3 auth_security.db) in exact FK dependency order.
 *   - Runs inside a single PostgreSQL transaction (all-or-nothing rollback on any error).
 *   - Preserves exact IDs, scrypt password_hash, token_hash, otp_hash, and token_version.
 *   - Resets all BIGINT identity sequences after import.
 */
const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const { getPool, closePool } = require('../src/db/pgAdapter');

const MAIN_ORDER = [
  'roles', 'courses', 'achievements',
  'users',
  'enrollments', 'classes', 'units', 'audit_logs', 'student_achievements', 'certificates',
  'topics', 'lab_experiments', 'games', 'mandatory_questions', 'numerical_problems', 'coding_problems', 'evaluation_rubrics',
  'subtopics', 'learning_content', 'formulas', 'videos', 'visualizations', 'questions',
  'scipy_lab_progress', 'game_progress_state', 'game_sessions', 'game_challenge_templates',
  'game_difficulty_settings', 'student_question_progress', 'numerical_submissions',
  'coding_test_cases', 'coding_submissions', 'progress_records', 'learning_activity',
  'question_options', 'practice_attempts', 'programming_test_cases', 'submissions',
  'game_attempts', 'game_challenge_sessions', 'game_challenge_history',
  'submission_files', 'evaluations', 'game_challenge_attempts',
  'evaluation_feedback',
];
const AUTH_ORDER = ['user_auth_state', 'verification_tokens', 'password_reset_tokens'];

const BOOLEAN_COLS = new Set([
  'is_active', 'is_published', 'is_verified', 'is_correct', 'allow_reattempt',
  'is_enabled', 'completed', 'is_hidden', 'is_current', 'allow_adaptive', 'email_verified',
]);
const TIMESTAMPTZ_COLS = new Set([
  'created_at', 'updated_at', 'enrolled_at', 'attempted_at', 'started_at', 'submitted_at',
  'uploaded_at', 'evaluated_at', 'last_viewed_at', 'earned_at', 'completed_at', 'issued_at',
  'last_login_at', 'solved_at', 'email_verified_at', 'password_changed_at',
]);
const JSONB_COLS = new Set([
  'objectives_json', 'outcomes_json', 'textbooks_json', 'references_json', 'tools_json',
  'solved_examples_json', 'applications_json', 'common_mistakes_json', 'key_takeaways_json',
  'config_json', 'test_results_json', 'metadata_json', 'details_json', 'payload_json',
  'base_config_json', 'generated_config_json', 'options_json', 'inputs_json',
  'completed_levels_json', 'game_state_json',
]);

function parseArg(name) {
  const hit = process.argv.find((a) => a.startsWith(`--${name}=`));
  return hit ? hit.slice(name.length + 3) : null;
}

function convertValue(colName, val, rawType) {
  if (val === null || val === undefined) return null;
  if (BOOLEAN_COLS.has(colName)) return Boolean(Number(val));
  if (JSONB_COLS.has(colName)) {
    if (typeof val === 'string') {
      try { return JSON.stringify(JSON.parse(val)); } catch { return val; }
    }
    return JSON.stringify(val);
  }
  if (TIMESTAMPTZ_COLS.has(colName) && typeof val === 'string' && rawType !== 'INTEGER') {
    const trimmed = val.trim();
    if (!trimmed) return null;
    if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(trimmed)) return trimmed.replace(' ', 'T') + 'Z';
    return trimmed;
  }
  return val;
}

async function main() {
  const dryRun = process.argv.includes('--dry-run');
  const backupDirArg = parseArg('backup-dir');
  if (!backupDirArg) {
    throw new Error('Provide --backup-dir=<path-to-fresh-backup-folder>.');
  }
  const backupDir = path.resolve(backupDirArg);
  const mainBakPath = path.join(backupDir, 'quantum_hub.backup.db');
  const authBakPath = path.join(backupDir, 'auth_security.backup.db');
  const schemaPath = path.resolve('supabase/migrations/001_complete_48_table_schema.sql');

  for (const p of [mainBakPath, authBakPath, schemaPath]) {
    if (!fs.existsSync(p)) throw new Error(`Required file not found: ${p}`);
  }

  const mainDb = new DatabaseSync(mainBakPath, { readOnly: true });
  const authDb = new DatabaseSync(authBakPath, { readOnly: true });

  const plan = [];
  for (const t of MAIN_ORDER) plan.push({ db: mainDb, src: 'quantum_hub.db', table: t });
  for (const t of AUTH_ORDER) plan.push({ db: authDb, src: 'auth_security.db', table: t });

  if (dryRun) {
    let total = 0;
    for (const item of plan) {
      const c = item.db.prepare(`SELECT COUNT(*) AS c FROM "${item.table}"`).get().c;
      total += c;
      console.log(`[DRY-RUN] ${item.src} -> public.${item.table}: ${c} rows`);
    }
    mainDb.close();
    authDb.close();
    console.log(`[DRY-RUN] TOTAL TABLES=${plan.length}, TOTAL ROWS=${total}. No PostgreSQL connection made.`);
    return;
  }

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('STOP: DATABASE_URL is not configured. Set it in .env and re-run with node --env-file=.env.');
  }

  const pool = getPool();
  const client = await pool.connect();
  try {
    // 1. Check whether target already contains ANY rows in any of our 48 tables
    const nonEmpty = [];
    for (const item of plan) {
      const existsRes = await client.query(`SELECT to_regclass($1) AS oid`, [`public."${item.table}"`]);
      if (existsRes.rows[0].oid) {
        const cntRes = await client.query(`SELECT COUNT(*)::int AS c FROM public."${item.table}"`);
        if (cntRes.rows[0].c > 0) nonEmpty.push(`${item.table}=${cntRes.rows[0].c}`);
      }
    }
    if (nonEmpty.length > 0) {
      throw new Error(`STOP: Target PostgreSQL database is NOT empty (${nonEmpty.join(', ')}). Refusing to overwrite existing data.`);
    }

    // 2. Execute schema creation + data load inside a single atomic transaction
    const schemaSql = fs.readFileSync(schemaPath, 'utf8');
    await client.query('BEGIN');
    await client.query(schemaSql);

    for (const item of plan) {
      const colInfo = item.db.prepare(`PRAGMA table_info("${item.table}")`).all();
      const colNames = colInfo.map((c) => c.name);
      const colTypes = Object.fromEntries(colInfo.map((c) => [c.name, (c.type || 'TEXT').toUpperCase()]));
      const rows = item.db.prepare(`SELECT * FROM "${item.table}"`).all();

      if (rows.length > 0) {
        const quotedCols = colNames.map((n) => `"${n}"`).join(', ');
        const placeholders = colNames.map((_, i) => `$${i + 1}`).join(', ');
        const insertSql = `INSERT INTO public."${item.table}" (${quotedCols}) VALUES (${placeholders})`;
        for (const r of rows) {
          const vals = colNames.map((n) => convertValue(n, r[n], colTypes[n]));
          await client.query(insertSql, vals);
        }
      }

      // Reset identity sequence if table has an `id` column
      if (colNames.includes('id')) {
        await client.query(
          `SELECT setval(
             pg_get_serial_sequence($1, 'id'),
             COALESCE((SELECT MAX("id") FROM public."${item.table}"), 1),
             (SELECT MAX("id") IS NOT NULL FROM public."${item.table}")
           )`,
          [`public."${item.table}"`]
        );
      }
      console.log(`MIGRATED public.${item.table}: ${rows.length} rows`);
    }

    // 3. Strict in-transaction row-count verification before COMMIT
    for (const item of plan) {
      const srcCnt = item.db.prepare(`SELECT COUNT(*) AS c FROM "${item.table}"`).get().c;
      const dstCnt = (await client.query(`SELECT COUNT(*)::int AS c FROM public."${item.table}"`)).rows[0].c;
      if (srcCnt !== dstCnt) {
        throw new Error(`ROW COUNT MISMATCH on ${item.table}: SQLite=${srcCnt}, PostgreSQL=${dstCnt}. Rolling back!`);
      }
    }

    await client.query('COMMIT');
    console.log('SUCCESS: All 48 tables migrated & verified inside atomic transaction.');
  } catch (err) {
    try { await client.query('ROLLBACK'); } catch {}
    throw err;
  } finally {
    client.release();
    await closePool();
    mainDb.close();
    authDb.close();
  }
}

main().catch((err) => {
  console.error('[MIGRATION ERROR]', err.message);
  process.exit(1);
});
