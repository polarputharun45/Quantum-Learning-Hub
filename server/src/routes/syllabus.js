const express = require('express');
const { getDb, transaction } = require('../db/connection');
const { requireAuth, optionalAuth, requireRole } = require('../middleware/auth');
const { safeJsonParse, sanitizeText, logAudit, logActivity } = require('../utils/security');
const { tryAwardAchievement, checkUnitMastery, checkXpMilestone } = require('../utils/achievements');

const router = express.Router();

function extractYoutubeId(url) {
  if (!url || typeof url !== 'string') return null;
  const m = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/);
  return m ? m[1] : null;
}

// Public course overview & syllabus summary
router.get('/course', optionalAuth, (req, res) => {
  const db = getDb();
  const course = db.prepare(`SELECT * FROM courses WHERE code = 'CSE218'`).get();
  if (!course) return res.status(404).json({ error: 'Course not found.' });

  const units = db
    .prepare(`SELECT * FROM units WHERE course_id = ? ORDER BY sort_order ASC`)
    .all(course.id);

  const enriched = units.map((u) => {
    const topics = db
      .prepare(
        `SELECT t.id, t.slug, t.title, t.difficulty, t.estimated_minutes, t.sort_order, t.is_published
         FROM topics t WHERE t.unit_id = ? ${req.user && ['faculty', 'admin'].includes(req.user.role) ? '' : 'AND t.is_published = 1'}
         ORDER BY t.sort_order ASC`
      )
      .all(u.id);

    let completedCount = 0;
    const topicsWithStatus = topics.map((t) => {
      let progressStatus = 'not_started';
      let timeSpent = 0;
      let practiceCount = 0;
      let evaluatedCount = 0;
      if (req.user) {
        const pr = db
          .prepare(`SELECT status, time_spent_seconds FROM progress_records WHERE user_id = ? AND topic_id = ?`)
          .get(req.user.id, t.id);
        if (pr) {
          progressStatus = pr.status;
          timeSpent = pr.time_spent_seconds;
          if (pr.status === 'completed') completedCount += 1;
        }
        practiceCount = db
          .prepare(
            `SELECT COUNT(*) AS c FROM practice_attempts pa
             JOIN questions q ON q.id = pa.question_id
             WHERE pa.user_id = ? AND q.topic_id = ?`
          )
          .get(req.user.id, t.id).c;
        evaluatedCount = db
          .prepare(
            `SELECT COUNT(*) AS c FROM evaluations WHERE user_id = ? AND topic_id = ? AND is_current = 1`
          )
          .get(req.user.id, t.id).c;
      }
      return {
        ...t,
        progress_status: progressStatus,
        time_spent_seconds: timeSpent,
        practice_attempts: practiceCount,
        evaluated_count: evaluatedCount,
      };
    });

    const labs = db
      .prepare(`SELECT id, title, objective, tools, sort_order FROM lab_experiments WHERE unit_id = ? ORDER BY sort_order ASC`)
      .all(u.id);

    return {
      ...u,
      topics: topicsWithStatus,
      labs,
      completed_topics: completedCount,
      total_topics: topics.length,
      progress_percent: topics.length ? Math.round((completedCount / topics.length) * 100) : 0,
    };
  });

  res.json({
    course: {
      ...course,
      objectives: safeJsonParse(course.objectives_json),
      outcomes: safeJsonParse(course.outcomes_json),
      textbooks: safeJsonParse(course.textbooks_json),
      references: safeJsonParse(course.references_json),
      tools: safeJsonParse(course.tools_json),
    },
    units: enriched,
  });
});

// Full topic detail for center learning panel
router.get('/topics/:slugOrId', optionalAuth, (req, res) => {
  const db = getDb();
  const key = req.params.slugOrId;
  const isNumeric = /^\d+$/.test(key);
  const topic = db
    .prepare(
      `SELECT t.*, u.unit_number, u.title AS unit_title, u.course_outcome
       FROM topics t JOIN units u ON u.id = t.unit_id
       WHERE ${isNumeric ? 't.id = ?' : 't.slug = ?'}`
    )
    .get(isNumeric ? Number(key) : key);

  if (!topic) return res.status(404).json({ error: 'Topic not found.' });

  const content = db.prepare(`SELECT * FROM learning_content WHERE topic_id = ?`).get(topic.id);
  const subtopics = db.prepare(`SELECT * FROM subtopics WHERE topic_id = ? ORDER BY sort_order`).all(topic.id);
  const formulas = db.prepare(`SELECT * FROM formulas WHERE topic_id = ? ORDER BY sort_order`).all(topic.id);
  const videos = db
    .prepare(`SELECT * FROM videos WHERE topic_id = ? OR (topic_id IS NULL AND unit_id = ?) ORDER BY id ASC`)
    .all(topic.id, topic.unit_id);
  const unitVideos = videos.length
    ? videos
    : db.prepare(`SELECT * FROM videos WHERE unit_id = ? ORDER BY id ASC`).all(topic.unit_id);
  const visualizations = db.prepare(`SELECT * FROM visualizations WHERE unit_id = ?`).all(topic.unit_id);
  const labs = db.prepare(`SELECT * FROM lab_experiments WHERE unit_id = ? ORDER BY sort_order`).all(topic.unit_id);
  const questionCount = db
    .prepare(`SELECT COUNT(*) AS c FROM questions WHERE topic_id = ? AND is_published = 1`)
    .get(topic.id).c;

  let progress = null;
  if (req.user) {
    progress = db
      .prepare(`SELECT * FROM progress_records WHERE user_id = ? AND topic_id = ?`)
      .get(req.user.id, topic.id);
    if (!progress) {
      db.prepare(`INSERT OR IGNORE INTO progress_records (user_id, topic_id, status) VALUES (?, ?, 'in_progress')`)
        .run(req.user.id, topic.id);
      progress = db
        .prepare(`SELECT * FROM progress_records WHERE user_id = ? AND topic_id = ?`)
        .get(req.user.id, topic.id);
    } else {
      db.prepare(`UPDATE progress_records SET last_viewed_at = datetime('now') WHERE id = ?`).run(progress.id);
    }
  }

  res.json({
    topic,
    subtopics,
    content: content
      ? {
          ...content,
          solved_examples: safeJsonParse(content.solved_examples_json),
          applications: safeJsonParse(content.applications_json),
          common_mistakes: safeJsonParse(content.common_mistakes_json),
          key_takeaways: safeJsonParse(content.key_takeaways_json),
        }
      : null,
    formulas,
    videos: unitVideos,
    visualizations,
    labs,
    question_count: questionCount,
    progress,
  });
});

// Update progress status / time spent
router.post('/topics/:id/progress', requireAuth, (req, res) => {
  const topicId = Number(req.params.id);
  const { status, add_seconds } = req.body;
  const db = getDb();
  const topic = db.prepare(`SELECT id, unit_id, title FROM topics WHERE id = ?`).get(topicId);
  if (!topic) return res.status(404).json({ error: 'Topic not found.' });

  const addSec = Math.max(0, Math.min(3600, Number(add_seconds) || 0));
  const validStatuses = ['not_started', 'in_progress', 'completed'];
  const nextStatus = validStatuses.includes(status) ? status : null;

  const existing = db
    .prepare(`SELECT * FROM progress_records WHERE user_id = ? AND topic_id = ?`)
    .get(req.user.id, topicId);

  let awarded = [];
  if (!existing) {
    db.prepare(
      `INSERT INTO progress_records (user_id, topic_id, status, time_spent_seconds, completed_at)
       VALUES (?, ?, ?, ?, ?)`
    ).run(
      req.user.id,
      topicId,
      nextStatus || 'in_progress',
      addSec,
      nextStatus === 'completed' ? new Date().toISOString() : null
    );
  } else {
    const finalStatus = nextStatus || existing.status;
    db.prepare(
      `UPDATE progress_records
       SET status = ?, time_spent_seconds = time_spent_seconds + ?, last_viewed_at = datetime('now'),
           completed_at = CASE WHEN ? = 'completed' AND completed_at IS NULL THEN datetime('now') ELSE completed_at END
       WHERE id = ?`
    ).run(finalStatus, addSec, finalStatus, existing.id);
  }

  if (nextStatus === 'completed' && (!existing || existing.status !== 'completed')) {
    db.prepare(`UPDATE users SET xp_points = xp_points + 20 WHERE id = ?`).run(req.user.id);
    logActivity(req.user.id, 'concept_completed', `Completed concept: ${topic.title}`, topic.unit_id, topic.id);
    const a1 = tryAwardAchievement(req.user.id, 'FIRST_STEP');
    const a2 = checkUnitMastery(req.user.id, topic.unit_id);
    const a3 = checkXpMilestone(req.user.id);
    awarded = [a1, a2, a3].filter(Boolean);
  }

  const updated = db
    .prepare(`SELECT * FROM progress_records WHERE user_id = ? AND topic_id = ?`)
    .get(req.user.id, topicId);
  res.json({ progress: updated, achievements_earned: awarded });
});

// All videos
router.get('/videos', (_req, res) => {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT v.*, u.unit_number, u.title AS unit_title, t.title AS topic_title
       FROM videos v
       JOIN units u ON u.id = v.unit_id
       LEFT JOIN topics t ON t.id = v.topic_id
       ORDER BY u.unit_number ASC, v.id ASC`
    )
    .all();
  res.json({ videos: rows });
});

// All visualizations
router.get('/visualizations', (_req, res) => {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT vz.*, u.unit_number, u.title AS unit_title
       FROM visualizations vz
       JOIN units u ON u.id = vz.unit_id
       ORDER BY u.unit_number ASC, vz.id ASC`
    )
    .all();
  res.json({ visualizations: rows });
});

// All lab experiments
router.get('/labs', (_req, res) => {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT l.*, u.unit_number, u.title AS unit_title
       FROM lab_experiments l JOIN units u ON u.id = l.unit_id
       ORDER BY u.unit_number ASC, l.sort_order ASC`
    )
    .all();
  res.json({ labs: rows });
});

// ---------- FACULTY / ADMIN CONTENT MANAGEMENT ----------

router.post('/topics', requireAuth, requireRole('faculty', 'admin'), (req, res) => {
  try {
    const unitId = Number(req.body.unit_id);
    const title = sanitizeText(req.body.title, 200);
    const difficulty = ['beginner', 'intermediate', 'advanced'].includes(req.body.difficulty)
      ? req.body.difficulty
      : 'intermediate';
    const estimatedMinutes = Math.max(5, Math.min(240, Number(req.body.estimated_minutes) || 25));

    if (!unitId || !title) {
      return res.status(400).json({ error: 'unit_id and title are required.' });
    }
    const baseSlug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const slug = `${baseSlug}-${Date.now().toString(36).slice(-4)}`;

    const db = getDb();
    const maxOrder = db.prepare(`SELECT COALESCE(MAX(sort_order), 0) AS m FROM topics WHERE unit_id = ?`).get(unitId).m;

    const topicId = transaction(() => {
      const r = db
        .prepare(
          `INSERT INTO topics (unit_id, slug, title, difficulty, estimated_minutes, sort_order)
           VALUES (?, ?, ?, ?, ?, ?)`
        )
        .run(unitId, slug, title, difficulty, estimatedMinutes, maxOrder + 1);
      const id = r.lastInsertRowid;

      db.prepare(
        `INSERT INTO learning_content (topic_id, simple_definition, beginner_explanation, detailed_explanation, mathematical_representation, derivation, updated_by)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      ).run(
        id,
        sanitizeText(req.body.simple_definition || title, 1000),
        sanitizeText(req.body.beginner_explanation || '', 5000),
        sanitizeText(req.body.detailed_explanation || '', 10000),
        sanitizeText(req.body.mathematical_representation || '', 2000),
        sanitizeText(req.body.derivation || '', 5000),
        req.user.id
      );
      return id;
    });

    logAudit(req.user.id, 'CREATE_TOPIC', 'topic', topicId, { title, unitId }, req);
    res.status(201).json({ id: topicId, slug, message: 'Topic created.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to create topic.', detail: err.message });
  }
});

router.put('/topics/:id', requireAuth, requireRole('faculty', 'admin'), (req, res) => {
  try {
    const topicId = Number(req.params.id);
    const db = getDb();
    const topic = db.prepare(`SELECT * FROM topics WHERE id = ?`).get(topicId);
    if (!topic) return res.status(404).json({ error: 'Topic not found.' });

    transaction(() => {
      if (req.body.title !== undefined || req.body.difficulty !== undefined || req.body.is_published !== undefined) {
        db.prepare(
          `UPDATE topics SET title = ?, difficulty = ?, is_published = ?, estimated_minutes = ?, updated_at = datetime('now') WHERE id = ?`
        ).run(
          sanitizeText(req.body.title ?? topic.title, 200),
          ['beginner', 'intermediate', 'advanced'].includes(req.body.difficulty) ? req.body.difficulty : topic.difficulty,
          req.body.is_published !== undefined ? (req.body.is_published ? 1 : 0) : topic.is_published,
          Number(req.body.estimated_minutes) || topic.estimated_minutes,
          topicId
        );
      }

      if (req.body.simple_definition !== undefined || req.body.detailed_explanation !== undefined) {
        const existing = db.prepare(`SELECT * FROM learning_content WHERE topic_id = ?`).get(topicId);
        if (existing) {
          db.prepare(
            `UPDATE learning_content
             SET simple_definition = ?, beginner_explanation = ?, detailed_explanation = ?,
                 mathematical_representation = ?, derivation = ?,
                 solved_examples_json = ?, applications_json = ?, common_mistakes_json = ?, key_takeaways_json = ?,
                 updated_by = ?, updated_at = datetime('now')
             WHERE topic_id = ?`
          ).run(
            sanitizeText(req.body.simple_definition ?? existing.simple_definition, 1500),
            sanitizeText(req.body.beginner_explanation ?? existing.beginner_explanation, 6000),
            sanitizeText(req.body.detailed_explanation ?? existing.detailed_explanation, 12000),
            sanitizeText(req.body.mathematical_representation ?? existing.mathematical_representation, 2000),
            sanitizeText(req.body.derivation ?? existing.derivation, 6000),
            req.body.solved_examples ? JSON.stringify(req.body.solved_examples) : existing.solved_examples_json,
            req.body.applications ? JSON.stringify(req.body.applications) : existing.applications_json,
            req.body.common_mistakes ? JSON.stringify(req.body.common_mistakes) : existing.common_mistakes_json,
            req.body.key_takeaways ? JSON.stringify(req.body.key_takeaways) : existing.key_takeaways_json,
            req.user.id,
            topicId
          );
        }
      }
    });

    logAudit(req.user.id, 'UPDATE_TOPIC', 'topic', topicId, {}, req);
    res.json({ ok: true, message: 'Topic updated.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update topic.', detail: err.message });
  }
});

router.delete('/topics/:id', requireAuth, requireRole('faculty', 'admin'), (req, res) => {
  const topicId = Number(req.params.id);
  const db = getDb();
  const r = db.prepare(`DELETE FROM topics WHERE id = ?`).run(topicId);
  if (!r.changes) return res.status(404).json({ error: 'Topic not found.' });
  logAudit(req.user.id, 'DELETE_TOPIC', 'topic', topicId, {}, req);
  res.json({ ok: true });
});

router.post('/topics/:id/formulas', requireAuth, requireRole('faculty', 'admin'), (req, res) => {
  const topicId = Number(req.params.id);
  const label = sanitizeText(req.body.label, 160);
  const latex = sanitizeText(req.body.latex, 1500);
  const description = sanitizeText(req.body.description || '', 500);
  if (!label || !latex) return res.status(400).json({ error: 'label and latex are required.' });
  const db = getDb();
  const r = db
    .prepare(`INSERT INTO formulas (topic_id, label, latex, description) VALUES (?, ?, ?, ?)`)
    .run(topicId, label, latex, description);
  res.status(201).json({ id: r.lastInsertRowid });
});

router.delete('/formulas/:id', requireAuth, requireRole('faculty', 'admin'), (req, res) => {
  const db = getDb();
  db.prepare(`DELETE FROM formulas WHERE id = ?`).run(Number(req.params.id));
  res.json({ ok: true });
});

router.post('/videos', requireAuth, requireRole('faculty', 'admin'), (req, res) => {
  const unitId = Number(req.body.unit_id);
  const topicId = req.body.topic_id ? Number(req.body.topic_id) : null;
  const title = sanitizeText(req.body.title, 200);
  const url = sanitizeText(req.body.url, 500);
  const source = sanitizeText(req.body.source || 'External Resource', 120);
  const durationLabel = sanitizeText(req.body.duration_label || 'Lecture', 40);

  if (!unitId || !title || !url || !/^https?:\/\//i.test(url)) {
    return res.status(400).json({ error: 'Valid unit_id, title, and http(s) URL are required.' });
  }
  const youtubeId = extractYoutubeId(url);
  const db = getDb();
  const r = db
    .prepare(
      `INSERT INTO videos (unit_id, topic_id, title, url, youtube_id, source, duration_label, added_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(unitId, topicId, title, url, youtubeId, source, durationLabel, req.user.id);
  logAudit(req.user.id, 'ADD_VIDEO', 'video', r.lastInsertRowid, { title, url }, req);
  res.status(201).json({ id: r.lastInsertRowid, youtube_id: youtubeId });
});

router.delete('/videos/:id', requireAuth, requireRole('faculty', 'admin'), (req, res) => {
  const db = getDb();
  db.prepare(`DELETE FROM videos WHERE id = ?`).run(Number(req.params.id));
  logAudit(req.user.id, 'DELETE_VIDEO', 'video', req.params.id, {}, req);
  res.json({ ok: true });
});

module.exports = router;
