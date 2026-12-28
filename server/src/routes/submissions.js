const express = require('express');
const path = require('node:path');
const fs = require('node:fs');
const db = require('../db/connection');
const { requireAuth } = require('../middleware/auth');
const { uploadSubmissionFiles } = require('../middleware/upload');
const { runPythonCode, evaluatePythonTestCases } = require('../utils/sandbox');
const { sanitizeText, safeJsonParse, logAudit, logActivity } = require('../utils/security');
const { tryAwardAchievement, checkXpMilestone } = require('../utils/achievements');
const config = require('../config');

const router = express.Router();

router.post('/code/run', requireAuth, async (req, res) => {
  try {
    const code = String(req.body.code || '');
    const language = String(req.body.language || 'python').toLowerCase();
    if (language !== 'python') {
      return res.status(400).json({ error: 'Use /api/platform/coding for Java execution.' });
    }
    const result = await runPythonCode(code);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: 'Code execution failed.', detail: err.message });
  }
});

router.post('/programming', requireAuth, async (req, res) => {
  try {
    const questionId = req.body.question_id ? Number(req.body.question_id) : null;
    const unitId = Number(req.body.unit_id);
    const topicId = req.body.topic_id ? Number(req.body.topic_id) : null;
    const code = String(req.body.code || '');
    const title = sanitizeText(req.body.title || 'Programming Solution', 200);
    const language = String(req.body.language || 'python').toLowerCase();

    if (!unitId) return res.status(400).json({ error: 'unit_id is required.' });
    if (!code.trim()) return res.status(400).json({ error: 'Code cannot be empty.' });
    if (language !== 'python') {
      return res.status(400).json({ error: 'Java sandbox execution is handled in Code Arena.' });
    }

    let maxMarks = 10;
    let autoMarks = null;
    let testResults = [];
    let execOutput = '';

    if (questionId) {
      const q = await db.get(`SELECT * FROM questions WHERE id = ?`, [questionId]);
      if (q) maxMarks = q.max_marks;
      const testCases = await db.all(`SELECT * FROM programming_test_cases WHERE question_id = ? ORDER BY sort_order`, [questionId]);
      if (testCases.length > 0) {
        const evalRes = await evaluatePythonTestCases(code, testCases);
        testResults = evalRes.results;
        if (evalRes.error) {
          execOutput = evalRes.error;
          autoMarks = 0;
        } else {
          autoMarks = Number((evalRes.scoreRatio * maxMarks).toFixed(2));
          execOutput = `Passed ${evalRes.passedCount} / ${evalRes.totalCount} test cases.`;
        }
      } else {
        const runRes = await runPythonCode(code);
        execOutput = runRes.ok ? runRes.stdout : runRes.stderr;
      }
    } else {
      const runRes = await runPythonCode(code);
      execOutput = runRes.ok ? runRes.stdout : runRes.stderr;
    }

    const prevRow = db.isPostgres()
      ? await db.get(
          `SELECT COUNT(*) AS c FROM submissions WHERE user_id = ? AND question_id IS NOT DISTINCT FROM ? AND submission_type = 'programming'`,
          [req.user.id, questionId]
        )
      : await db.get(
          `SELECT COUNT(*) AS c FROM submissions WHERE user_id = ? AND question_id IS ? AND submission_type = 'programming'`,
          [req.user.id, questionId]
        );
    const prevCount = Number(prevRow?.c || 0);

    const r = await db.run(
      `INSERT INTO submissions
       (user_id, unit_id, topic_id, question_id, submission_type, title, code_language, code_content, execution_output, test_results_json, auto_marks, max_marks, version, status)
       VALUES (?, ?, ?, ?, 'programming', ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
      [
        req.user.id, unitId, topicId, questionId, title, language, code, execOutput,
        JSON.stringify(testResults), autoMarks, maxMarks, prevCount + 1,
      ]
    );

    const achievements = [];
    if (testResults.length > 0 && testResults.every((t) => t.passed)) {
      await db.run(`UPDATE users SET xp_points = xp_points + 40 WHERE id = ?`, [req.user.id]);
      const a1 = await tryAwardAchievement(req.user.id, 'CODE_RUNNER');
      const a2 = await checkXpMilestone(req.user.id);
      if (a1) achievements.push(a1);
      if (a2) achievements.push(a2);
    }

    logActivity(req.user.id, 'code_submission', `Submitted programming lab: ${title}`, unitId, topicId);
    res.status(201).json({
      id: r.lastInsertRowid,
      auto_marks: autoMarks,
      max_marks: maxMarks,
      execution_output: execOutput,
      test_results: testResults,
      achievements_earned: achievements,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to submit code.', detail: err.message });
  }
});

router.post('/handwritten', requireAuth, (req, res) => {
  uploadSubmissionFiles.array('files', config.MAX_FILES_PER_SUBMISSION)(req, res, async (uploadErr) => {
    if (uploadErr) return res.status(400).json({ error: uploadErr.message || 'File upload validation failed.' });
    try {
      const files = req.files || [];
      const unitId = Number(req.body.unit_id);
      const topicId = req.body.topic_id ? Number(req.body.topic_id) : null;
      const questionId = req.body.question_id ? Number(req.body.question_id) : null;
      const title = sanitizeText(req.body.title || 'Handwritten Solution', 200);
      const textAnswer = sanitizeText(req.body.text_answer || '', 5000);

      if (!unitId) {
        files.forEach((f) => fs.rmSync(f.path, { force: true }));
        return res.status(400).json({ error: 'Please select a unit.' });
      }
      if (files.length === 0 && !textAnswer) {
        return res.status(400).json({ error: 'Please upload at least one JPG, PNG, or PDF file (or write a descriptive answer).' });
      }

      let maxMarks = 10;
      if (questionId) {
        const q = await db.get(`SELECT max_marks FROM questions WHERE id = ?`, [questionId]);
        if (q) maxMarks = q.max_marks;
      }

      const subType = files.length ? 'handwritten' : 'descriptive';
      const prevRow = db.isPostgres()
        ? await db.get(
            `SELECT COUNT(*) AS c FROM submissions WHERE user_id = ? AND unit_id = ? AND submission_type = ? AND question_id IS NOT DISTINCT FROM ?`,
            [req.user.id, unitId, subType, questionId]
          )
        : await db.get(
            `SELECT COUNT(*) AS c FROM submissions WHERE user_id = ? AND unit_id = ? AND submission_type = ? AND question_id IS ?`,
            [req.user.id, unitId, subType, questionId]
          );
      const prevCount = Number(prevRow?.c || 0);

      const subId = await db.transaction(async (tx) => {
        const r = await tx.run(
          `INSERT INTO submissions
           (user_id, unit_id, topic_id, question_id, submission_type, title, text_answer, max_marks, version, status)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
          [req.user.id, unitId, topicId, questionId, subType, title, textAnswer || null, maxMarks, prevCount + 1]
        );
        const id = r.lastInsertRowid;
        for (let idx = 0; idx < files.length; idx++) {
          const f = files[idx];
          await tx.run(
            `INSERT INTO submission_files (submission_id, original_name, stored_name, mime_type, size_bytes, page_order)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [id, sanitizeText(f.originalname, 255), f.filename, f.mimetype, f.size, idx + 1]
          );
        }
        return id;
      });

      logActivity(req.user.id, 'handwritten_submission', `Uploaded submission: ${title} (${files.length} file(s))`, unitId, topicId);
      logAudit(req.user.id, 'CREATE_SUBMISSION', 'submission', subId, { files: files.length }, req);

      res.status(201).json({
        id: subId,
        version: prevCount + 1,
        file_count: files.length,
        message: 'Submission uploaded successfully and queued for faculty evaluation.',
      });
    } catch (err) {
      res.status(500).json({ error: 'Failed to save submission.', detail: err.message });
    }
  });
});

router.get('/mine', requireAuth, async (req, res) => {
  const rows = await db.all(
    `SELECT s.*, u.unit_number, u.title AS unit_title, t.title AS topic_title, q.prompt AS question_prompt,
            e.id AS evaluation_id, e.academic_marks, e.understanding_score, e.strengths, e.improvement_areas,
            e.evaluated_at, eu.full_name AS evaluator_name
     FROM submissions s
     JOIN units u ON u.id = s.unit_id
     LEFT JOIN topics t ON t.id = s.topic_id
     LEFT JOIN questions q ON q.id = s.question_id
     LEFT JOIN evaluations e ON e.submission_id = s.id AND e.is_current = 1
     LEFT JOIN users eu ON eu.id = e.evaluator_id
     WHERE s.user_id = ?
     ORDER BY s.id DESC`,
    [req.user.id]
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
    enriched.push({
      ...row,
      test_results: typeof row.test_results_json === 'string' ? safeJsonParse(row.test_results_json) : (row.test_results_json || []),
      files,
      comments,
    });
  }

  res.json({ submissions: enriched });
});

router.get('/files/:fileId', requireAuth, async (req, res) => {
  const fileId = Number(req.params.fileId);
  const file = await db.get(
    `SELECT sf.*, s.user_id AS owner_id
     FROM submission_files sf
     JOIN submissions s ON s.id = sf.submission_id
     WHERE sf.id = ?`,
    [fileId]
  );
  if (!file) return res.status(404).json({ error: 'File not found.' });

  const isOwner = Number(file.owner_id) === Number(req.user.id);
  const isStaff = ['faculty', 'admin'].includes(req.user.role);
  if (!isOwner && !isStaff) return res.status(403).json({ error: 'Forbidden: you do not have access to this file.' });

  const safePath = path.join(config.UPLOAD_DIR, path.basename(file.stored_name));
  if (!fs.existsSync(safePath)) return res.status(404).json({ error: 'Stored file missing on disk.' });

  res.setHeader('Content-Type', file.mime_type);
  res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(file.original_name)}"`);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  fs.createReadStream(safePath).pipe(res);
});

module.exports = router;
