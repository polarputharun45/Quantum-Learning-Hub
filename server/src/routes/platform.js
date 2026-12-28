const express = require('express');
const crypto = require('node:crypto');
const PDFDocument = require('pdfkit');
const QRCode = require('qrcode');
const { getDb } = require('../db/connection');
const { requireAuth, requireRole } = require('../middleware/auth');
const { runSingle, judgeSubmission } = require('../utils/codeJudge');
const { safeJsonParse, logAudit, logActivity } = require('../utils/security');

const router = express.Router();

// =============================================================================
// WEIGHTED PROGRESS CALCULATION ENGINE (EXACT 25/25/20/20/10 = 100%)
// Quantum Games & Concept Views are STRICTLY EXCLUDED from overall %!
// Opening pages / clicking buttons / starting games NEVER grants credit.
// =============================================================================
function computeWeightedProgress(userId) {
  const db = getDb();

  // 1. Mandatory Questions (25% — 250 questions)
  const totalMandatory = db.prepare(`SELECT COUNT(*) AS c FROM mandatory_questions WHERE is_published = 1`).get().c;
  const solvedMandatory = db
    .prepare(`SELECT COUNT(DISTINCT question_id) AS c FROM student_question_progress WHERE user_id = ? AND status = 'solved'`)
    .get(userId).c;
  const mandatoryRatio = totalMandatory > 0 ? Math.min(1, solvedMandatory / totalMandatory) : 0;

  // 2. Quantum Arena / Practice Module (25% — published practice questions)
  const totalArena = db.prepare(`SELECT COUNT(*) AS c FROM questions WHERE is_published = 1 AND question_type != 'programming'`).get().c;
  const solvedArena = db
    .prepare(
      `SELECT COUNT(DISTINCT pa.question_id) AS c
       FROM practice_attempts pa
       JOIN questions q ON q.id = pa.question_id
       WHERE pa.user_id = ? AND pa.is_correct = 1 AND q.is_published = 1 AND q.question_type != 'programming'`
    )
    .get(userId).c;
  const arenaRatio = totalArena > 0 ? Math.min(1, solvedArena / totalArena) : 0;

  // 3. Numerical Questions (20%)
  const totalNumerical = db.prepare(`SELECT COUNT(*) AS c FROM numerical_problems`).get().c;
  const solvedNumerical = db
    .prepare(`SELECT COUNT(DISTINCT problem_id) AS c FROM numerical_submissions WHERE user_id = ? AND is_correct = 1`)
    .get(userId).c;
  const numericalRatio = totalNumerical > 0 ? Math.min(1, solvedNumerical / totalNumerical) : 0;

  // 4. Code Arena — Java (30) + Python (30) = 60 problems (20%)
  const totalJava = db.prepare(`SELECT COUNT(*) AS c FROM coding_problems WHERE language_track = 'java'`).get().c;
  const solvedJava = db
    .prepare(`SELECT COUNT(DISTINCT cs.problem_id) AS c FROM coding_submissions cs JOIN coding_problems cp ON cp.id = cs.problem_id WHERE cs.user_id = ? AND cs.verdict = 'Accepted' AND cp.language_track = 'java'`)
    .get(userId).c;
  const totalPython = db.prepare(`SELECT COUNT(*) AS c FROM coding_problems WHERE language_track = 'python'`).get().c;
  const solvedPython = db
    .prepare(`SELECT COUNT(DISTINCT cs.problem_id) AS c FROM coding_submissions cs JOIN coding_problems cp ON cp.id = cs.problem_id WHERE cs.user_id = ? AND cs.verdict = 'Accepted' AND cp.language_track = 'python'`)
    .get(userId).c;
  const totalCoding = totalJava + totalPython;
  const solvedCoding = solvedJava + solvedPython;
  const codingRatio = totalCoding > 0 ? Math.min(1, solvedCoding / totalCoding) : 0;

  // 5. PythonSciPy Lab (10% — 10 official CSE218 lab experiments)
  const totalLabsTarget = db.prepare(`SELECT COUNT(*) AS c FROM lab_experiments`).get().c || 10;
  const doneLabs = db
    .prepare(`SELECT COUNT(DISTINCT lab_id) AS c FROM scipy_lab_progress WHERE user_id = ? AND status = 'completed'`)
    .get(userId).c;
  const labsRatio = totalLabsTarget > 0 ? Math.min(1, doneLabs / totalLabsTarget) : 0;

  const breakdown = {
    mandatory_questions: { weight: 25, completed: solvedMandatory, total: totalMandatory, pct: Number((mandatoryRatio * 25).toFixed(2)), raw_pct: Math.round(mandatoryRatio * 100) },
    quantum_arena: { weight: 25, completed: solvedArena, total: totalArena, pct: Number((arenaRatio * 25).toFixed(2)), raw_pct: Math.round(arenaRatio * 100) },
    numerical_questions: { weight: 20, completed: solvedNumerical, total: totalNumerical, pct: Number((numericalRatio * 20).toFixed(2)), raw_pct: Math.round(numericalRatio * 100) },
    code_arena: {
      weight: 20,
      completed: solvedCoding,
      total: totalCoding,
      pct: Number((codingRatio * 20).toFixed(2)),
      raw_pct: Math.round(codingRatio * 100),
      java: { completed: solvedJava, total: totalJava },
      python: { completed: solvedPython, total: totalPython },
    },
    python_scipy_lab: { weight: 10, completed: doneLabs, total: totalLabsTarget, pct: Number((labsRatio * 10).toFixed(2)), raw_pct: Math.round(labsRatio * 100) },
  };

  const overallPct = Number(
    (
      breakdown.mandatory_questions.pct +
      breakdown.quantum_arena.pct +
      breakdown.numerical_questions.pct +
      breakdown.code_arena.pct +
      breakdown.python_scipy_lab.pct
    ).toFixed(2)
  );

  // Separate Game Statistics (DO NOT add to overall %)
  const gameStates = db
    .prepare(`SELECT g.game_key, g.title, gps.current_level, gps.completed_levels_json, gps.total_score, gps.attempts_count FROM games g LEFT JOIN game_progress_state gps ON gps.game_id = g.id AND gps.user_id = ? ORDER BY g.id`)
    .all(userId);
  const gameStats = {
    games_played: gameStates.filter((g) => g.attempts_count > 0).length,
    levels_completed: gameStates.reduce((s, g) => s + (g.completed_levels_json ? JSON.parse(g.completed_levels_json).length : 0), 0),
    total_game_score: gameStates.reduce((s, g) => s + (g.total_score || 0), 0),
    per_game: gameStates.map((g) => ({
      game_key: g.game_key,
      title: g.title,
      current_level: g.current_level || 1,
      completed_levels: g.completed_levels_json ? JSON.parse(g.completed_levels_json).length : 0,
      total_score: g.total_score || 0,
    })),
  };

  // Unit-wise summary
  const units = db.prepare(`SELECT id, unit_number, title FROM units ORDER BY sort_order`).all();
  const unitProgress = units.map((u) => {
    const mqTotal = db.prepare(`SELECT COUNT(*) AS c FROM mandatory_questions WHERE unit_id = ?`).get(u.id).c;
    const mqSolved = db
      .prepare(`SELECT COUNT(DISTINCT sqp.question_id) AS c FROM student_question_progress sqp JOIN mandatory_questions mq ON mq.id = sqp.question_id WHERE sqp.user_id = ? AND mq.unit_id = ? AND sqp.status = 'solved'`)
      .get(userId, u.id).c;
    const numTotal = db.prepare(`SELECT COUNT(*) AS c FROM numerical_problems WHERE unit_id = ?`).get(u.id).c;
    const numSolved = db
      .prepare(`SELECT COUNT(DISTINCT ns.problem_id) AS c FROM numerical_submissions ns JOIN numerical_problems np ON np.id = ns.problem_id WHERE ns.user_id = ? AND np.unit_id = ? AND ns.is_correct = 1`)
      .get(userId, u.id).c;
    const cTotal = db.prepare(`SELECT COUNT(*) AS c FROM coding_problems WHERE unit_id = ?`).get(u.id).c;
    const cSolved = db
      .prepare(`SELECT COUNT(DISTINCT cs.problem_id) AS c FROM coding_submissions cs JOIN coding_problems cp ON cp.id = cs.problem_id WHERE cs.user_id = ? AND cp.unit_id = ? AND cs.verdict = 'Accepted'`)
      .get(userId, u.id).c;
    const denom = mqTotal + numTotal + cTotal;
    const pct = denom > 0 ? Math.round(((mqSolved + numSolved + cSolved) / denom) * 100) : 0;
    return {
      unit_id: u.id,
      unit_number: u.unit_number,
      title: u.title,
      mandatory_solved: mqSolved,
      mandatory_total: mqTotal,
      numerical_solved: numSolved,
      numerical_total: numTotal,
      coding_solved: cSolved,
      coding_total: cTotal,
      pct,
    };
  });

  return { overall_pct: overallPct, eligible_for_certificate: overallPct >= 99.99, breakdown, game_stats: gameStats, units: unitProgress };
}

// =============================================================================
// 1. COMMON 250 MANDATORY QUESTION BANK (shared questions, independent progress!)
// =============================================================================
router.get('/mandatory', requireAuth, (req, res) => {
  const db = getDb();
  const unitId = req.query.unit_id ? Number(req.query.unit_id) : null;
  const view = String(req.query.view || 'pending'); // pending | solved | incorrect | revision | all | history

  const rows = db
    .prepare(
      `SELECT mq.id, mq.q_code, mq.unit_id, u.unit_number, mq.topic_title, mq.title, mq.prompt,
              mq.formula_latex, mq.difficulty, mq.options_json,
              COALESCE(sqp.status, 'not_started') AS status,
              sqp.last_answer, COALESCE(sqp.attempts_count, 0) AS attempts_count, sqp.solved_at,
              CASE WHEN sqp.status = 'solved' THEN mq.explanation ELSE NULL END AS explanation,
              CASE WHEN sqp.status IN ('solved','incorrect','revision_required') THEN mq.correct_answer ELSE NULL END AS correct_answer_hint
       FROM mandatory_questions mq
       JOIN units u ON u.id = mq.unit_id
       LEFT JOIN student_question_progress sqp ON sqp.question_id = mq.id AND sqp.user_id = ?
       WHERE mq.is_published = 1 ${unitId ? 'AND mq.unit_id = ?' : ''}
       ORDER BY u.unit_number ASC, mq.q_code ASC`
    )
    .all(...(unitId ? [req.user.id, unitId] : [req.user.id]));

  const mapped = rows.map((r) => ({
    ...r,
    options: safeJsonParse(r.options_json, []).map((text, idx) => ({
      key: String.fromCharCode(65 + idx),
      text,
    })),
  }));

  let filtered = mapped;
  if (view === 'pending') filtered = mapped.filter((q) => q.status !== 'solved');
  else if (view === 'solved') filtered = mapped.filter((q) => q.status === 'solved');
  else if (view === 'incorrect') filtered = mapped.filter((q) => q.status === 'incorrect');
  else if (view === 'revision') filtered = mapped.filter((q) => q.status === 'incorrect' || q.status === 'revision_required');
  else if (view === 'history') filtered = mapped.filter((q) => q.attempts_count > 0);

  const counts = {
    total: mapped.length,
    solved: mapped.filter((q) => q.status === 'solved').length,
    pending: mapped.filter((q) => q.status !== 'solved').length,
    incorrect: mapped.filter((q) => q.status === 'incorrect').length,
    revision: mapped.filter((q) => q.status === 'incorrect' || q.status === 'revision_required').length,
    not_started: mapped.filter((q) => q.status === 'not_started').length,
  };

  res.json({ counts, questions: filtered });
});

router.post('/mandatory/:qCode/submit', requireAuth, (req, res) => {
  const db = getDb();
  const q = db.prepare(`SELECT * FROM mandatory_questions WHERE q_code = ? AND is_published = 1`).get(req.params.qCode);
  if (!q) return res.status(404).json({ error: 'Mandatory question not found.' });

  const ans = String(req.body?.answer || '').trim().toUpperCase();
  if (!ans) return res.status(400).json({ error: 'Please select an answer option (A, B, C, or D).' });

  const existing = db
    .prepare(`SELECT * FROM student_question_progress WHERE user_id = ? AND question_id = ?`)
    .get(req.user.id, q.id);

  // Prevent duplicate completion credit if already solved!
  const alreadySolved = existing && existing.status === 'solved';
  const isCorrect = ans === q.correct_answer.toUpperCase();
  const nextStatus = alreadySolved ? 'solved' : isCorrect ? 'solved' : 'incorrect';

  db.prepare(
    `INSERT INTO student_question_progress (user_id, question_id, status, last_answer, attempts_count, solved_at, updated_at)
     VALUES (?, ?, ?, ?, 1, ?, datetime('now'))
     ON CONFLICT(user_id, question_id) DO UPDATE SET
       status = ?,
       last_answer = excluded.last_answer,
       attempts_count = attempts_count + 1,
       solved_at = COALESCE(solved_at, excluded.solved_at),
       updated_at = datetime('now')`
  ).run(req.user.id, q.id, nextStatus, ans, isCorrect ? new Date().toISOString() : null, nextStatus);

  let xpAwarded = 0;
  if (isCorrect && !alreadySolved) {
    xpAwarded = q.difficulty === 'hard' ? 15 : q.difficulty === 'medium' ? 10 : 6;
    db.prepare(`UPDATE users SET xp_points = xp_points + ? WHERE id = ?`).run(xpAwarded, req.user.id);
    logActivity(req.user.id, 'mandatory_solved', `Solved ${q.q_code}: ${q.title}`, q.unit_id);
  }

  res.json({
    q_code: q.q_code,
    is_correct: isCorrect,
    status: nextStatus,
    duplicate_credit_prevented: alreadySolved,
    correct_answer: q.correct_answer,
    explanation: q.explanation,
    xp_earned: xpAwarded,
    progress: computeWeightedProgress(req.user.id),
  });
});

// =============================================================================
// 2. NUMERICAL PRACTICE MODULE (with formula, tolerance & step-by-step solution)
// =============================================================================
router.get('/numerical', requireAuth, (req, res) => {
  const db = getDb();
  const unitId = req.query.unit_id ? Number(req.query.unit_id) : null;
  const rows = db
    .prepare(
      `SELECT np.*, u.unit_number,
              (SELECT COUNT(*) FROM numerical_submissions ns WHERE ns.user_id = ? AND ns.problem_id = np.id) AS attempts,
              (SELECT MAX(is_correct) FROM numerical_submissions ns WHERE ns.user_id = ? AND ns.problem_id = np.id) AS solved,
              (SELECT submitted_value FROM numerical_submissions ns WHERE ns.user_id = ? AND ns.problem_id = np.id ORDER BY id DESC LIMIT 1) AS last_value
       FROM numerical_problems np
       JOIN units u ON u.id = np.unit_id
       ${unitId ? 'WHERE np.unit_id = ?' : ''}
       ORDER BY u.unit_number ASC, np.n_code ASC`
    )
    .all(...(unitId ? [req.user.id, req.user.id, req.user.id, unitId] : [req.user.id, req.user.id, req.user.id]));

  res.json({
    problems: rows.map((r) => ({
      id: r.id,
      n_code: r.n_code,
      unit_id: r.unit_id,
      unit_number: r.unit_number,
      topic: r.topic,
      title: r.title,
      prompt: r.prompt,
      formula_latex: r.formula_latex,
      inputs: safeJsonParse(r.inputs_json, {}),
      unit_label: r.unit_label,
      difficulty: r.difficulty,
      attempts: r.attempts,
      solved: Boolean(r.solved),
      last_value: r.last_value,
      // Only show worked solution after attempt!
      step_by_step_solution: r.attempts > 0 ? r.step_by_step_solution : null,
      explanation: r.attempts > 0 ? r.explanation : null,
      expected_value: r.solved ? r.expected_value : null,
    })),
  });
});

router.post('/numerical/:nCode/submit', requireAuth, (req, res) => {
  const db = getDb();
  const prob = db.prepare(`SELECT * FROM numerical_problems WHERE n_code = ?`).get(req.params.nCode);
  if (!prob) return res.status(404).json({ error: 'Numerical problem not found.' });

  const val = Number(req.body?.value);
  if (Number.isNaN(val)) return res.status(400).json({ error: 'Please enter a valid numeric value.' });

  const alreadySolved = Boolean(
    db.prepare(`SELECT 1 FROM numerical_submissions WHERE user_id = ? AND problem_id = ? AND is_correct = 1`).get(req.user.id, prob.id)
  );
  const isCorrect = Math.abs(val - prob.expected_value) <= prob.tolerance;

  db.prepare(`INSERT INTO numerical_submissions (user_id, problem_id, submitted_value, is_correct) VALUES (?, ?, ?, ?)`)
    .run(req.user.id, prob.id, val, isCorrect ? 1 : 0);

  let xpAwarded = 0;
  if (isCorrect && !alreadySolved) {
    xpAwarded = prob.difficulty === 'hard' ? 25 : prob.difficulty === 'medium' ? 18 : 12;
    db.prepare(`UPDATE users SET xp_points = xp_points + ? WHERE id = ?`).run(xpAwarded, req.user.id);
    logActivity(req.user.id, 'numerical_solved', `Solved numerical ${prob.n_code}: ${prob.title}`, prob.unit_id);
  }

  res.json({
    is_correct: isCorrect,
    expected_value: prob.expected_value,
    tolerance: prob.tolerance,
    step_by_step_solution: prob.step_by_step_solution,
    explanation: prob.explanation,
    duplicate_credit_prevented: alreadySolved,
    xp_earned: xpAwarded,
    progress: computeWeightedProgress(req.user.id),
  });
});

// =============================================================================
// 3. CODECHEF-STYLE PROGRAMMING PRACTICE ARENA (Python 3 + Java JDK)
// =============================================================================
router.get('/coding', requireAuth, (req, res) => {
  const db = getDb();
  const langFilter = req.query.language === 'java' || req.query.language === 'python' ? req.query.language : null;
  const rows = db
    .prepare(
      `SELECT cp.*, u.unit_number,
              (SELECT COUNT(*) FROM coding_submissions cs WHERE cs.user_id = ? AND cs.problem_id = cp.id) AS attempts,
              (SELECT 1 FROM coding_submissions cs WHERE cs.user_id = ? AND cs.problem_id = cp.id AND cs.verdict = 'Accepted' LIMIT 1) AS solved
       FROM coding_problems cp
       JOIN units u ON u.id = cp.unit_id
       ${langFilter ? 'WHERE cp.language_track = ?' : ''}
       ORDER BY cp.language_track DESC, CASE cp.difficulty WHEN 'easy' THEN 0 WHEN 'medium' THEN 1 ELSE 2 END, cp.c_code ASC`
    )
    .all(...(langFilter ? [req.user.id, req.user.id, langFilter] : [req.user.id, req.user.id]));

  const javaTotal = db.prepare(`SELECT COUNT(*) AS c FROM coding_problems WHERE language_track = 'java'`).get().c;
  const javaSolved = db.prepare(`SELECT COUNT(DISTINCT cs.problem_id) AS c FROM coding_submissions cs JOIN coding_problems cp ON cp.id = cs.problem_id WHERE cs.user_id = ? AND cs.verdict = 'Accepted' AND cp.language_track = 'java'`).get(req.user.id).c;
  const pyTotal = db.prepare(`SELECT COUNT(*) AS c FROM coding_problems WHERE language_track = 'python'`).get().c;
  const pySolved = db.prepare(`SELECT COUNT(DISTINCT cs.problem_id) AS c FROM coding_submissions cs JOIN coding_problems cp ON cp.id = cs.problem_id WHERE cs.user_id = ? AND cs.verdict = 'Accepted' AND cp.language_track = 'python'`).get(req.user.id).c;

  res.json({
    counts: {
      java: { completed: javaSolved, total: javaTotal },
      python: { completed: pySolved, total: pyTotal },
    },
    problems: rows.map((r) => ({
      ...r,
      solved: Boolean(r.solved),
      // STRICT: Never expose reference_solution or explanation BEFORE Accepted!
      reference_solution: r.solved ? r.reference_solution : null,
      explanation: r.solved ? r.explanation : null,
    })),
  });
});

router.get('/coding/:cCode/submissions', requireAuth, (req, res) => {
  const db = getDb();
  const prob = db.prepare(`SELECT id FROM coding_problems WHERE c_code = ?`).get(req.params.cCode);
  if (!prob) return res.status(404).json({ error: 'Coding problem not found.' });
  const subs = db
    .prepare(`SELECT id, language, verdict, passed_count, total_count, execution_time_ms, error_message, submitted_at FROM coding_submissions WHERE user_id = ? AND problem_id = ? ORDER BY id DESC LIMIT 20`)
    .all(req.user.id, prob.id);
  res.json({ submissions: subs });
});

router.post('/coding/:cCode/run', requireAuth, async (req, res) => {
  const db = getDb();
  const prob = db.prepare(`SELECT * FROM coding_problems WHERE c_code = ?`).get(req.params.cCode);
  if (!prob) return res.status(404).json({ error: 'Coding problem not found.' });

  const language = String(req.body?.language || 'python').toLowerCase();
  const code = String(req.body?.code || '');
  const customInput = req.body?.custom_input !== undefined ? String(req.body.custom_input) : prob.sample_input + '\n';

  const result = await runSingle(language, code, customInput, prob.time_limit_ms || 3500);
  res.json(result);
});

router.post('/coding/:cCode/submit', requireAuth, async (req, res) => {
  const db = getDb();
  const prob = db.prepare(`SELECT * FROM coding_problems WHERE c_code = ?`).get(req.params.cCode);
  if (!prob) return res.status(404).json({ error: 'Coding problem not found.' });

  const language = String(req.body?.language || 'python').toLowerCase();
  const code = String(req.body?.code || '');
  const testCases = db
    .prepare(`SELECT * FROM coding_test_cases WHERE problem_id = ? ORDER BY sort_order ASC`)
    .all(prob.id);

  const alreadySolved = Boolean(
    db.prepare(`SELECT 1 FROM coding_submissions WHERE user_id = ? AND problem_id = ? AND verdict = 'Accepted'`).get(req.user.id, prob.id)
  );

  const judgeRes = await judgeSubmission(language, code, testCases, prob.time_limit_ms || 3500);

  db.prepare(
    `INSERT INTO coding_submissions (user_id, problem_id, language, code, verdict, passed_count, total_count, execution_time_ms, error_message)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    req.user.id,
    prob.id,
    language === 'java' ? 'java' : 'python',
    code,
    judgeRes.verdict,
    judgeRes.passedCount,
    judgeRes.totalCount,
    judgeRes.executionTimeMs,
    judgeRes.errorMessage || null
  );

  let xpAwarded = 0;
  if (judgeRes.verdict === 'Accepted' && !alreadySolved) {
    xpAwarded = prob.difficulty === 'hard' ? 40 : prob.difficulty === 'medium' ? 30 : 20;
    db.prepare(`UPDATE users SET xp_points = xp_points + ? WHERE id = ?`).run(xpAwarded, req.user.id);
    logActivity(req.user.id, 'coding_accepted', `Accepted ${prob.c_code} (${language.toUpperCase()}): ${prob.title}`, prob.unit_id);
  }

  res.json({
    ...judgeRes,
    duplicate_credit_prevented: alreadySolved,
    xp_earned: xpAwarded,
    reference_solution: judgeRes.verdict === 'Accepted' ? prob.reference_solution : null,
    explanation: judgeRes.verdict === 'Accepted' ? prob.explanation : null,
    progress: computeWeightedProgress(req.user.id),
  });
});

// =============================================================================
// 3b. PYTHON SCIPY LAB — INDIVIDUAL PROGRESS TRACKING (10% of overall %)
// NO complete working solutions pre-filled! Students write their own code.
// =============================================================================
router.get('/scipy-labs', requireAuth, (req, res) => {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT l.id, l.unit_id, u.unit_number, u.title AS unit_title, l.title, l.objective,
              l.tools, l.instructions, l.math_concept, l.expected_output, l.minimal_template, l.sort_order,
              COALESCE(p.status, 'pending') AS status,
              COALESCE(p.attempts_count, 0) AS attempts_count,
              p.last_code, p.last_output, p.completed_at,
              CASE WHEN p.status = 'completed' THEN l.explanation ELSE NULL END AS explanation
       FROM lab_experiments l
       JOIN units u ON u.id = l.unit_id
       LEFT JOIN scipy_lab_progress p ON p.lab_id = l.id AND p.user_id = ?
       ORDER BY u.unit_number ASC, l.sort_order ASC`
    )
    .all(req.user.id);

  const total = rows.length;
  const completed = rows.filter((r) => r.status === 'completed').length;
  const incorrect = rows.filter((r) => r.status === 'incorrect').length;
  const pending = total - completed;

  res.json({
    summary: {
      total,
      completed,
      pending,
      incorrect,
      completion_pct: total > 0 ? Math.round((completed / total) * 100) : 0,
    },
    labs: rows,
  });
});

router.post('/scipy-labs/:labId/run', requireAuth, async (req, res) => {
  const code = String(req.body?.code || '');
  const result = await runSingle('python', code, '', 5000);
  res.json(result);
});

router.post('/scipy-labs/:labId/submit', requireAuth, async (req, res) => {
  const db = getDb();
  const labId = Number(req.params.labId);
  const lab = db.prepare(`SELECT * FROM lab_experiments WHERE id = ?`).get(labId);
  if (!lab) return res.status(404).json({ error: 'Lab experiment not found.' });

  const code = String(req.body?.code || '');
  if (!code.trim()) return res.status(400).json({ error: 'Please write your Python solution before submitting.' });

  const runRes = await runSingle('python', code, '', 5000);
  const actual = (runRes.stdout || '').trim();
  const expected = String(lab.expected_output || '').trim();
  const passed = runRes.verdict === 'OK' && actual.includes(expected);

  const existing = db.prepare(`SELECT * FROM scipy_lab_progress WHERE user_id = ? AND lab_id = ?`).get(req.user.id, labId);
  const alreadyCompleted = existing && existing.status === 'completed';
  const nextStatus = alreadyCompleted || passed ? 'completed' : 'incorrect';

  db.prepare(
    `INSERT INTO scipy_lab_progress (user_id, lab_id, status, attempts_count, last_code, last_output, completed_at, updated_at)
     VALUES (?, ?, ?, 1, ?, ?, ?, datetime('now'))
     ON CONFLICT(user_id, lab_id) DO UPDATE SET
       status = ?,
       attempts_count = attempts_count + 1,
       last_code = excluded.last_code,
       last_output = excluded.last_output,
       completed_at = COALESCE(completed_at, excluded.completed_at),
       updated_at = datetime('now')`
  ).run(req.user.id, labId, nextStatus, code, actual || runRes.stderr, passed ? new Date().toISOString() : null, nextStatus);

  let xpAwarded = 0;
  if (passed && !alreadyCompleted) {
    xpAwarded = 35;
    db.prepare(`UPDATE users SET xp_points = xp_points + ? WHERE id = ?`).run(xpAwarded, req.user.id);
    logActivity(req.user.id, 'scipy_lab_completed', `Validated ${lab.title}`, lab.unit_id);
  }

  res.json({
    passed,
    status: nextStatus,
    verdict: passed ? 'Passed' : runRes.verdict === 'OK' ? 'Output Mismatch' : runRes.verdict,
    stdout: actual,
    stderr: runRes.stderr,
    expected_output: expected,
    durationMs: runRes.durationMs,
    explanation: passed ? lab.explanation : null,
    xp_earned: xpAwarded,
    duplicate_credit_prevented: alreadyCompleted,
    progress: computeWeightedProgress(req.user.id),
  });
});

// =============================================================================
// 4. WEIGHTED PROGRESS ENDPOINT (20/25/15/15/15/10 = 100%)
// =============================================================================
router.get('/progress', requireAuth, (req, res) => {
  const prog = computeWeightedProgress(req.user.id);
  const db = getDb();
  const cert = db.prepare(`SELECT * FROM certificates WHERE user_id = ?`).get(req.user.id);
  res.json({ ...prog, certificate: cert || null });
});

// =============================================================================
// 5. VERIFIED CERTIFICATE ISSUANCE, PDF DOWNLOAD & PUBLIC QR VERIFICATION
// =============================================================================
router.post('/certificate/issue', requireAuth, (req, res) => {
  const prog = computeWeightedProgress(req.user.id);
  if (!prog.eligible_for_certificate) {
    return res.status(403).json({
      error: `Certificate locked: current verified completion is ${prog.overall_pct}%. You must reach 100% completion across all weighted activities.`,
      overall_pct: prog.overall_pct,
    });
  }

  const db = getDb();
  let cert = db.prepare(`SELECT * FROM certificates WHERE user_id = ?`).get(req.user.id);
  if (!cert) {
    const certId = `KARE-CSE218-${new Date().getFullYear()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    db.prepare(
      `INSERT INTO certificates (certificate_id, user_id, student_name, course_code, course_title, institution, overall_pct)
       VALUES (?, ?, ?, 'CSE218', 'Quantum Computation and Information', 'Kalasalingam Academy of Research and Education', ?)`
    ).run(certId, req.user.id, req.user.full_name, prog.overall_pct);
    cert = db.prepare(`SELECT * FROM certificates WHERE user_id = ?`).get(req.user.id);
    logAudit(req.user.id, 'CERTIFICATE_ISSUED', 'certificate', cert.certificate_id, { overall_pct: prog.overall_pct }, req);
  }
  res.json({ certificate: cert });
});

router.get('/certificate/download', requireAuth, async (req, res) => {
  const db = getDb();
  const cert = db.prepare(`SELECT * FROM certificates WHERE user_id = ?`).get(req.user.id);
  if (!cert) return res.status(404).json({ error: 'No issued certificate found. Reach 100% completion first.' });

  const verifyUrl = `${req.protocol}://${req.get('host')}/verify/${cert.certificate_id}`;
  const qrDataUrl = await QRCode.toDataURL(verifyUrl, { width: 140, margin: 1 });
  const qrBuf = Buffer.from(qrDataUrl.split(',')[1], 'base64');

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${cert.certificate_id}.pdf"`);

  const doc = new PDFDocument({ size: 'A4', layout: 'landscape', margin: 48 });
  doc.pipe(res);

  // Decorative Navy Border
  doc.rect(24, 24, doc.page.width - 48, doc.page.height - 48).lineWidth(4).stroke('#1362f5');
  doc.rect(34, 34, doc.page.width - 68, doc.page.height - 68).lineWidth(1.5).stroke('#06b6d4');

  doc.fillColor('#0b1938').fontSize(20).font('Helvetica-Bold').text(cert.institution.toUpperCase(), { align: 'center' });
  doc.moveDown(0.3).fontSize(12).font('Helvetica').fillColor('#475569').text('Deemed to be University • Accredited by NAAC "A++" Grade', { align: 'center' });
  doc.moveDown(1.4).fontSize(32).font('Helvetica-Bold').fillColor('#1362f5').text('CERTIFICATE OF COMPLETION', { align: 'center' });
  doc.moveDown(1.0).fontSize(14).font('Helvetica').fillColor('#334155').text('This is to certify that', { align: 'center' });
  doc.moveDown(0.4).fontSize(28).font('Helvetica-Bold').fillColor('#0f172a').text(cert.student_name, { align: 'center' });
  doc.moveDown(0.6).fontSize(13).font('Helvetica').fillColor('#334155')
    .text(`has successfully completed all five units, 250 mandatory questions, numerical practice, coding arena challenges, quantum simulation games, and laboratory evaluations for`, { align: 'center', width: 640 });
  doc.moveDown(0.5).fontSize(18).font('Helvetica-Bold').fillColor('#0d4ce1').text(`${cert.course_code} — ${cert.course_title}`, { align: 'center' });
  doc.moveDown(0.5).fontSize(12).font('Helvetica').fillColor('#0f766e').text(`Verified Overall Completion: 100%`, { align: 'center' });

  doc.image(qrBuf, doc.page.width / 2 - 45, doc.page.height - 175, { width: 90 });
  doc.fontSize(9).fillColor('#475569').text(`Certificate ID: ${cert.certificate_id}`, 0, doc.page.height - 80, { align: 'center' });
  doc.text(`Issued: ${new Date(cert.issued_at + 'Z').toDateString()}  |  Verify at: ${verifyUrl}`, { align: 'center' });

  doc.end();
});

// Public verification URL
router.get('/verify/:certId', (req, res) => {
  const db = getDb();
  const cert = db.prepare(`SELECT certificate_id, student_name, course_code, course_title, institution, overall_pct, issued_at FROM certificates WHERE certificate_id = ?`).get(req.params.certId);
  if (!cert) return res.status(404).json({ valid: false, error: 'Certificate ID not found.' });
  res.json({ valid: true, certificate: cert });
});

// =============================================================================
// 6. FACULTY CLASS PROGRESS REPORT (ALL 100+ STUDENTS) & CSV EXPORT
// =============================================================================
router.get('/faculty/class-report', requireAuth, requireRole('faculty', 'admin'), (_req, res) => {
  const db = getDb();
  const students = db
    .prepare(
      `SELECT u.id, u.full_name, u.email, u.register_number, u.xp_points, u.last_login_at
       FROM users u JOIN roles r ON r.id = u.role_id
       WHERE r.name = 'student' AND u.is_active = 1
       ORDER BY u.full_name ASC`
    )
    .all();

  const report = students.map((s) => {
    const p = computeWeightedProgress(s.id);
    return {
      ...s,
      overall_pct: p.overall_pct,
      eligible_for_certificate: p.eligible_for_certificate,
      mandatory_solved: p.breakdown.mandatory_questions.completed,
      mandatory_total: p.breakdown.mandatory_questions.total,
      arena_solved: p.breakdown.quantum_arena.completed,
      numerical_solved: p.breakdown.numerical_questions.completed,
      java_solved: p.breakdown.code_arena.java.completed,
      python_solved: p.breakdown.code_arena.python.completed,
      labs_done: p.breakdown.python_scipy_lab.completed,
      games_levels_completed: p.game_stats.levels_completed,
      games_total_score: p.game_stats.total_game_score,
    };
  });

  res.json({ count: report.length, students: report });
});

router.get('/faculty/export-csv', requireAuth, requireRole('faculty', 'admin'), (_req, res) => {
  const db = getDb();
  const students = db
    .prepare(`SELECT u.id, u.full_name, u.email, u.register_number, u.xp_points FROM users u JOIN roles r ON r.id = u.role_id WHERE r.name = 'student' AND u.is_active = 1 ORDER BY u.full_name`)
    .all();

  const header = 'Name,Email,RegisterNo,Overall%,MandatorySolved,QuantumArenaSolved,NumericalSolved,JavaSolved,PythonSolved,SciPyLabsDone,GameLevelsCompleted(ExcludedFrom%),GameScore(ExcludedFrom%),XP\n';
  const lines = students.map((s) => {
    const p = computeWeightedProgress(s.id);
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    return [
      esc(s.full_name), esc(s.email), esc(s.register_number || ''),
      p.overall_pct,
      p.breakdown.mandatory_questions.completed, p.breakdown.quantum_arena.completed,
      p.breakdown.numerical_questions.completed,
      p.breakdown.code_arena.java.completed, p.breakdown.code_arena.python.completed,
      p.breakdown.python_scipy_lab.completed,
      p.game_stats.levels_completed, p.game_stats.total_game_score, s.xp_points,
    ].join(',');
  });

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="CSE218-Class-Report.csv"');
  res.send(header + lines.join('\n'));
});

module.exports = { router, computeWeightedProgress };
