const express = require('express');
const db = require('../db/connection');
const { requireAuth, requireRole } = require('../middleware/auth');
const { sanitizeText, safeJsonParse, logAudit, logActivity } = require('../utils/security');

const router = express.Router();

router.get('/rubrics', requireAuth, async (_req, res) => {
  const rubrics = await db.all(`SELECT * FROM evaluation_rubrics ORDER BY score_level DESC`);
  res.json({ rubrics });
});

router.get('/queue', requireAuth, requireRole('faculty', 'admin'), async (req, res) => {
  const conds = [];
  const params = [];

  if (req.query.status) { conds.push('s.status = ?'); params.push(String(req.query.status)); }
  if (req.query.unit_id) { conds.push('s.unit_id = ?'); params.push(Number(req.query.unit_id)); }
  if (req.query.type) { conds.push('s.submission_type = ?'); params.push(String(req.query.type)); }
  if (req.query.student_id) { conds.push('s.user_id = ?'); params.push(Number(req.query.student_id)); }

  const where = conds.length ? `WHERE ${conds.join(' AND ')}` : '';
  const rows = await db.all(
    `SELECT s.*, st.full_name AS student_name, st.email AS student_email, st.register_number,
            u.unit_number, u.title AS unit_title, t.title AS topic_title, q.prompt AS question_prompt,
            e.id AS evaluation_id, e.academic_marks, e.understanding_score, e.strengths, e.improvement_areas,
            e.version AS eval_version, e.evaluated_at
     FROM submissions s
     JOIN users st ON st.id = s.user_id
     JOIN units u ON u.id = s.unit_id
     LEFT JOIN topics t ON t.id = s.topic_id
     LEFT JOIN questions q ON q.id = s.question_id
     LEFT JOIN evaluations e ON e.submission_id = s.id AND e.is_current = 1
     ${where}
     ORDER BY CASE WHEN s.status = 'pending' THEN 0 WHEN s.status = 'in_review' THEN 1 ELSE 2 END, s.id DESC`,
    params
  );

  const enriched = [];
  for (const row of rows) {
    const files = await db.all(
      `SELECT id, original_name, mime_type, size_bytes, page_order, uploaded_at FROM submission_files WHERE submission_id = ? ORDER BY page_order`,
      [row.id]
    );
    const comments = row.evaluation_id
      ? await db.all(
          `SELECT ef.*, us.full_name AS author_name FROM evaluation_feedback ef
           JOIN users us ON us.id = ef.author_id WHERE ef.evaluation_id = ? ORDER BY ef.id ASC`,
          [row.evaluation_id]
        )
      : [];
    enriched.push({ ...row, test_results: safeJsonParse(row.test_results_json), files, comments });
  }

  res.json({ submissions: enriched });
});

router.post('/submissions/:id', requireAuth, requireRole('faculty', 'admin'), async (req, res) => {
  try {
    const submissionId = Number(req.params.id);
    const sub = await db.get(`SELECT * FROM submissions WHERE id = ?`, [submissionId]);
    if (!sub) return res.status(404).json({ error: 'Submission not found.' });

    const academicMarks = Number(req.body.academic_marks);
    const understandingScore = Number(req.body.understanding_score);
    const maxMarks = Number(req.body.max_marks) || sub.max_marks || 10;
    const strengths = sanitizeText(req.body.strengths || '', 2000);
    const improvementAreas = sanitizeText(req.body.improvement_areas || '', 2000);
    const comment = sanitizeText(req.body.comment || '', 3000);

    if (Number.isNaN(academicMarks) || academicMarks < 0 || academicMarks > maxMarks) {
      return res.status(400).json({ error: `Academic marks must be between 0 and ${maxMarks}.` });
    }
    if (!Number.isInteger(understandingScore) || understandingScore < 1 || understandingScore > 5) {
      return res.status(400).json({ error: 'Conceptual understanding score must be an integer between 1 and 5.' });
    }

    const evalId = await db.transaction(async (tx) => {
      const prevRow = await tx.get(`SELECT COALESCE(MAX(version), 0) AS v FROM evaluations WHERE submission_id = ?`, [submissionId]);
      const prev = Number(prevRow?.v || 0);

      await tx.run(`UPDATE evaluations SET is_current = 0 WHERE submission_id = ?`, [submissionId]);
      const r = await tx.run(
        `INSERT INTO evaluations
         (submission_id, user_id, unit_id, topic_id, evaluator_id, academic_marks, max_marks, understanding_score, strengths, improvement_areas, version, is_current)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          submissionId, sub.user_id, sub.unit_id, sub.topic_id, req.user.id,
          academicMarks, maxMarks, understandingScore, strengths || null, improvementAreas || null, prev + 1, true,
        ]
      );
      const id = r.lastInsertRowid;

      if (comment) {
        await tx.run(`INSERT INTO evaluation_feedback (evaluation_id, author_id, comment) VALUES (?, ?, ?)`, [id, req.user.id, comment]);
      }

      await tx.run(`UPDATE submissions SET status = 'evaluated', updated_at = datetime('now') WHERE id = ?`, [submissionId]);

      if (sub.topic_id) {
        await tx.run(
          `INSERT INTO progress_records (user_id, topic_id, status, completed_at)
           VALUES (?, ?, 'completed', datetime('now'))
           ON CONFLICT(user_id, topic_id) DO UPDATE SET status = 'completed', completed_at = COALESCE(progress_records.completed_at, datetime('now'))`,
          [sub.user_id, sub.topic_id]
        );
      }
      return id;
    });

    logAudit(req.user.id, 'EVALUATE_SUBMISSION', 'submission', submissionId, { academicMarks, maxMarks, understandingScore }, req);
    logActivity(
      sub.user_id,
      'evaluation_received',
      `Evaluated "${sub.title}": ${academicMarks}/${maxMarks} marks, Understanding ${understandingScore}/5`,
      sub.unit_id,
      sub.topic_id
    );

    res.status(201).json({ evaluation_id: evalId, message: 'Evaluation saved and student analytics updated.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to save evaluation.', detail: err.message });
  }
});

router.post('/direct', requireAuth, requireRole('faculty', 'admin'), async (req, res) => {
  const userId = Number(req.body.user_id);
  const unitId = Number(req.body.unit_id);
  const topicId = req.body.topic_id ? Number(req.body.topic_id) : null;
  const academicMarks = Number(req.body.academic_marks ?? 0);
  const maxMarks = Number(req.body.max_marks ?? 10);
  const understandingScore = Number(req.body.understanding_score);
  const comment = sanitizeText(req.body.comment || '', 2000);

  if (!userId || !unitId || !Number.isInteger(understandingScore) || understandingScore < 1 || understandingScore > 5) {
    return res.status(400).json({ error: 'user_id, unit_id, and understanding_score (1–5) are required.' });
  }

  const evalId = await db.transaction(async (tx) => {
    const resIns = await tx.run(
      `INSERT INTO evaluations
       (submission_id, user_id, unit_id, topic_id, evaluator_id, academic_marks, max_marks, understanding_score, strengths, improvement_areas, version, is_current)
       VALUES (NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`,
      [
        userId, unitId, topicId, req.user.id, academicMarks, maxMarks, understandingScore,
        sanitizeText(req.body.strengths || '', 1500) || null,
        sanitizeText(req.body.improvement_areas || '', 1500) || null,
        true,
      ]
    );
    if (comment) {
      await tx.run(`INSERT INTO evaluation_feedback (evaluation_id, author_id, comment) VALUES (?, ?, ?)`, [
        resIns.lastInsertRowid, req.user.id, comment,
      ]);
    }
    return resIns.lastInsertRowid;
  });

  logAudit(req.user.id, 'DIRECT_EVALUATION', 'user', userId, { unitId, topicId, understandingScore }, req);
  res.status(201).json({ evaluation_id: evalId });
});

router.get('/submissions/:id/history', requireAuth, async (req, res) => {
  const submissionId = Number(req.params.id);
  const sub = await db.get(`SELECT user_id FROM submissions WHERE id = ?`, [submissionId]);
  if (!sub) return res.status(404).json({ error: 'Submission not found.' });
  if (Number(sub.user_id) !== Number(req.user.id) && !['faculty', 'admin'].includes(req.user.role)) {
    return res.status(403).json({ error: 'Forbidden.' });
  }
  const rows = await db.all(
    `SELECT e.*, us.full_name AS evaluator_name
     FROM evaluations e JOIN users us ON us.id = e.evaluator_id
     WHERE e.submission_id = ?
     ORDER BY e.version DESC`,
    [submissionId]
  );
  res.json({ history: rows });
});

module.exports = router;
