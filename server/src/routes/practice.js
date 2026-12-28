const express = require('express');
const { getDb, transaction } = require('../db/connection');
const { requireAuth, requireRole } = require('../middleware/auth');
const { sanitizeText, logAudit, logActivity } = require('../utils/security');
const { tryAwardAchievement, checkXpMilestone } = require('../utils/achievements');

const router = express.Router();

// List questions (hides answer keys from students until attempted)
router.get('/questions', requireAuth, (req, res) => {
  const db = getDb();
  const isStaff = ['faculty', 'admin'].includes(req.user.role);
  const conditions = [];
  const params = [];

  if (!isStaff) {
    conditions.push('q.is_published = 1');
  }
  if (req.query.unit_id) {
    conditions.push('q.unit_id = ?');
    params.push(Number(req.query.unit_id));
  }
  if (req.query.topic_id) {
    conditions.push('q.topic_id = ?');
    params.push(Number(req.query.topic_id));
  }
  if (req.query.type) {
    conditions.push('q.question_type = ?');
    params.push(String(req.query.type));
  }
  if (req.query.difficulty) {
    conditions.push('q.difficulty = ?');
    params.push(String(req.query.difficulty));
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const rows = db
    .prepare(
      `SELECT q.*, u.unit_number, u.title AS unit_title, t.title AS topic_title
       FROM questions q
       JOIN units u ON u.id = q.unit_id
       LEFT JOIN topics t ON t.id = q.topic_id
       ${where}
       ORDER BY u.unit_number ASC, q.id ASC`
    )
    .all(...params);

  const result = rows.map((q) => {
    const options = db
      .prepare(`SELECT id, option_key, option_text ${isStaff ? ', is_correct' : ''} FROM question_options WHERE question_id = ? ORDER BY sort_order`)
      .all(q.id);
    const testCases = isStaff
      ? db.prepare(`SELECT * FROM programming_test_cases WHERE question_id = ? ORDER BY sort_order`).all(q.id)
      : db
          .prepare(`SELECT id, name, input_code, expected_output, is_hidden FROM programming_test_cases WHERE question_id = ? AND is_hidden = 0 ORDER BY sort_order`)
          .all(q.id);

    const latestAttempt = db
      .prepare(`SELECT id, submitted_answer, is_correct, marks_awarded, status, feedback, attempted_at FROM practice_attempts WHERE user_id = ? AND question_id = ? ORDER BY id DESC LIMIT 1`)
      .get(req.user.id, q.id);

    const out = {
      id: q.id,
      unit_id: q.unit_id,
      unit_number: q.unit_number,
      unit_title: q.unit_title,
      topic_id: q.topic_id,
      topic_title: q.topic_title,
      question_type: q.question_type,
      prompt: q.prompt,
      formula_latex: q.formula_latex,
      difficulty: q.difficulty,
      max_marks: q.max_marks,
      starter_code: q.starter_code,
      language: q.language,
      allow_reattempt: Boolean(q.allow_reattempt),
      is_published: Boolean(q.is_published),
      options,
      test_cases: testCases,
      latest_attempt: latestAttempt || null,
    };

    if (isStaff || latestAttempt) {
      out.explanation = q.explanation;
      out.rubric = q.rubric;
    }
    if (isStaff) {
      out.correct_answer = q.correct_answer;
      out.expected_solution = q.expected_solution;
    }
    return out;
  });

  res.json({ questions: result });
});

// Submit a practice answer
router.post('/questions/:id/attempt', requireAuth, (req, res) => {
  const questionId = Number(req.params.id);
  const db = getDb();
  const q = db.prepare(`SELECT * FROM questions WHERE id = ? AND is_published = 1`).get(questionId);
  if (!q) return res.status(404).json({ error: 'Question not found.' });

  const rawAnswer = req.body.answer;
  const submittedAnswer = Array.isArray(rawAnswer) ? rawAnswer.sort().join(',') : sanitizeText(String(rawAnswer ?? ''), 8000);
  if (!submittedAnswer) {
    return res.status(400).json({ error: 'Please provide an answer before submitting.' });
  }

  let isCorrect = null;
  let marksAwarded = null;
  let status = 'pending_review';
  let feedback = 'Submitted for faculty evaluation.';
  const achievements = [];

  if (q.question_type === 'mcq' || q.question_type === 'msq') {
    const expected = String(q.correct_answer || '')
      .split(',')
      .map((s) => s.trim().toUpperCase())
      .filter(Boolean)
      .sort()
      .join(',');
    const got = submittedAnswer
      .split(',')
      .map((s) => s.trim().toUpperCase())
      .filter(Boolean)
      .sort()
      .join(',');
    isCorrect = got === expected ? 1 : 0;
    marksAwarded = isCorrect ? q.max_marks : 0;
    status = 'auto_graded';
    feedback = isCorrect ? 'Correct!' : `Incorrect. Correct answer: ${expected}`;
  } else if (q.question_type === 'math' || q.question_type === 'short') {
    const expectedStr = String(q.correct_answer || '').trim().toLowerCase().replace(/\s+/g, ' ');
    const gotStr = submittedAnswer.toLowerCase().replace(/\s+/g, ' ');
    const numExp = Number(expectedStr);
    const numGot = Number(gotStr);
    const numericMatch = !Number.isNaN(numExp) && !Number.isNaN(numGot) && Math.abs(numExp - numGot) < 0.015;
    isCorrect = numericMatch || gotStr === expectedStr ? 1 : 0;
    marksAwarded = isCorrect ? q.max_marks : 0;
    status = 'auto_graded';
    feedback = isCorrect ? 'Correct!' : `Expected: ${q.correct_answer}`;
  }

  const r = db
    .prepare(
      `INSERT INTO practice_attempts (user_id, question_id, submitted_answer, is_correct, marks_awarded, status, feedback)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .run(req.user.id, q.id, submittedAnswer, isCorrect, marksAwarded, status, feedback);

  if (isCorrect === 1) {
    db.prepare(`UPDATE users SET xp_points = xp_points + ? WHERE id = ?`).run(Math.round(q.max_marks * 5), req.user.id);
    const a1 = tryAwardAchievement(req.user.id, 'PERFECT_QUIZ');
    const a2 = checkXpMilestone(req.user.id);
    if (a1) achievements.push(a1);
    if (a2) achievements.push(a2);
  }

  logActivity(
    req.user.id,
    'practice_attempt',
    `Attempted ${q.question_type.toUpperCase()} question (${status === 'auto_graded' ? (isCorrect ? 'Correct' : 'Incorrect') : 'Submitted'})`,
    q.unit_id,
    q.topic_id
  );

  res.status(201).json({
    attempt_id: r.lastInsertRowid,
    is_correct: isCorrect === null ? null : Boolean(isCorrect),
    marks_awarded: marksAwarded,
    max_marks: q.max_marks,
    status,
    feedback,
    explanation: q.explanation,
    achievements_earned: achievements,
  });
});

// Student attempt history
router.get('/history', requireAuth, (req, res) => {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT pa.*, q.prompt, q.question_type, q.max_marks, q.difficulty, u.unit_number, t.title AS topic_title
       FROM practice_attempts pa
       JOIN questions q ON q.id = pa.question_id
       JOIN units u ON u.id = q.unit_id
       LEFT JOIN topics t ON t.id = q.topic_id
       WHERE pa.user_id = ?
       ORDER BY pa.id DESC
       LIMIT 100`
    )
    .all(req.user.id);
  res.json({ attempts: rows });
});

// ---------- FACULTY / ADMIN QUESTION MANAGEMENT ----------

router.post('/questions', requireAuth, requireRole('faculty', 'admin'), (req, res) => {
  try {
    const unitId = Number(req.body.unit_id);
    const topicId = req.body.topic_id ? Number(req.body.topic_id) : null;
    const type = ['mcq', 'msq', 'short', 'math', 'descriptive', 'programming'].includes(req.body.question_type)
      ? req.body.question_type
      : 'mcq';
    const prompt = sanitizeText(req.body.prompt, 4000);
    const difficulty = ['easy', 'medium', 'hard'].includes(req.body.difficulty) ? req.body.difficulty : 'medium';
    const maxMarks = Math.max(1, Math.min(100, Number(req.body.max_marks) || 5));

    if (!unitId || !prompt) {
      return res.status(400).json({ error: 'unit_id and prompt are required.' });
    }

    const db = getDb();
    const qId = transaction(() => {
      const r = db
        .prepare(
          `INSERT INTO questions
           (unit_id, topic_id, question_type, prompt, formula_latex, difficulty, max_marks, correct_answer, expected_solution, rubric, explanation, starter_code, language, is_published, created_by)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          unitId,
          topicId,
          type,
          prompt,
          sanitizeText(req.body.formula_latex || '', 1000) || null,
          difficulty,
          maxMarks,
          sanitizeText(req.body.correct_answer || '', 500) || null,
          sanitizeText(req.body.expected_solution || '', 4000) || null,
          sanitizeText(req.body.rubric || '', 2000) || null,
          sanitizeText(req.body.explanation || '', 3000) || null,
          sanitizeText(req.body.starter_code || '', 8000) || null,
          sanitizeText(req.body.language || 'python', 30),
          req.body.is_published === false ? 0 : 1,
          req.user.id
        );
      const id = r.lastInsertRowid;

      if (Array.isArray(req.body.options)) {
        req.body.options.forEach((opt, i) => {
          if (opt && opt.option_text) {
            db.prepare(
              `INSERT INTO question_options (question_id, option_key, option_text, is_correct, sort_order)
               VALUES (?, ?, ?, ?, ?)`
            ).run(id, sanitizeText(opt.option_key || String.fromCharCode(65 + i), 5), sanitizeText(opt.option_text, 500), opt.is_correct ? 1 : 0, i + 1);
          }
        });
      }

      if (Array.isArray(req.body.test_cases)) {
        req.body.test_cases.forEach((tc, i) => {
          if (tc && tc.expected_output !== undefined) {
            db.prepare(
              `INSERT INTO programming_test_cases (question_id, name, input_code, expected_output, is_hidden, weight, sort_order)
               VALUES (?, ?, ?, ?, ?, ?, ?)`
            ).run(id, sanitizeText(tc.name || `Test ${i + 1}`, 120), String(tc.input_code || ''), String(tc.expected_output), tc.is_hidden ? 1 : 0, Number(tc.weight) || 1, i + 1);
          }
        });
      }
      return id;
    });

    logAudit(req.user.id, 'CREATE_QUESTION', 'question', qId, { type, unitId }, req);
    res.status(201).json({ id: qId, message: 'Question created.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to create question.', detail: err.message });
  }
});

router.patch('/questions/:id', requireAuth, requireRole('faculty', 'admin'), (req, res) => {
  const qId = Number(req.params.id);
  const db = getDb();
  const q = db.prepare(`SELECT * FROM questions WHERE id = ?`).get(qId);
  if (!q) return res.status(404).json({ error: 'Question not found.' });

  db.prepare(
    `UPDATE questions SET prompt = ?, difficulty = ?, max_marks = ?, is_published = ?, explanation = ?, rubric = ?, correct_answer = ?, updated_at = datetime('now') WHERE id = ?`
  ).run(
    req.body.prompt !== undefined ? sanitizeText(req.body.prompt, 4000) : q.prompt,
    ['easy', 'medium', 'hard'].includes(req.body.difficulty) ? req.body.difficulty : q.difficulty,
    req.body.max_marks !== undefined ? Number(req.body.max_marks) : q.max_marks,
    req.body.is_published !== undefined ? (req.body.is_published ? 1 : 0) : q.is_published,
    req.body.explanation !== undefined ? sanitizeText(req.body.explanation, 3000) : q.explanation,
    req.body.rubric !== undefined ? sanitizeText(req.body.rubric, 2000) : q.rubric,
    req.body.correct_answer !== undefined ? sanitizeText(req.body.correct_answer, 500) : q.correct_answer,
    qId
  );
  logAudit(req.user.id, 'UPDATE_QUESTION', 'question', qId, {}, req);
  res.json({ ok: true });
});

router.delete('/questions/:id', requireAuth, requireRole('faculty', 'admin'), (req, res) => {
  const db = getDb();
  db.prepare(`DELETE FROM questions WHERE id = ?`).run(Number(req.params.id));
  logAudit(req.user.id, 'DELETE_QUESTION', 'question', req.params.id, {}, req);
  res.json({ ok: true });
});

module.exports = router;
