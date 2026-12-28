const express = require('express');
const db = require('../db/connection');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();

router.get('/student', requireAuth, async (req, res) => {
  const userId = req.user.id;

  const totalUnits = Number((await db.get(`SELECT COUNT(*) AS c FROM units`)).c || 0);
  const totalConcepts = Number((await db.get(`SELECT COUNT(*) AS c FROM topics WHERE is_published = 1`)).c || 0);
  const conceptsCompleted = Number((await db.get(`SELECT COUNT(*) AS c FROM progress_records WHERE user_id = ? AND status = 'completed'`, [userId])).c || 0);
  const totalTimeSec = Number((await db.get(`SELECT COALESCE(SUM(time_spent_seconds), 0) AS s FROM progress_records WHERE user_id = ?`, [userId])).s || 0);

  const practiceStats = await db.get(
    `SELECT COUNT(*) AS attempted,
            COALESCE(SUM(CASE WHEN is_correct = 1 THEN 1 ELSE 0 END), 0) AS correct,
            COALESCE(SUM(marks_awarded), 0) AS marks_awarded
     FROM practice_attempts WHERE user_id = ?`,
    [userId]
  );

  const subStats = await db.get(
    `SELECT COUNT(*) AS total,
            COALESCE(SUM(CASE WHEN status IN ('pending','in_review') THEN 1 ELSE 0 END), 0) AS pending
     FROM submissions WHERE user_id = ?`,
    [userId]
  );

  const evalAvgRow = await db.get(
    `SELECT ROUND(AVG(understanding_score), 2) AS avg_score, COUNT(*) AS eval_count
     FROM evaluations WHERE user_id = ? AND is_current = 1`,
    [userId]
  );

  const gameStats = await db.get(
    `SELECT COUNT(*) AS sessions, COALESCE(SUM(xp_earned), 0) AS xp_earned,
            COALESCE(SUM(correct_count), 0) AS correct, COALESCE(SUM(total_questions), 0) AS total_q
     FROM game_sessions WHERE user_id = ? AND completed = 1`,
    [userId]
  );

  const achievements = await db.all(
    `SELECT a.code, a.title, a.description, a.icon, a.xp_bonus, sa.earned_at
     FROM student_achievements sa JOIN achievements a ON a.id = sa.achievement_id
     WHERE sa.user_id = ? ORDER BY sa.earned_at DESC`,
    [userId]
  );

  const conceptUnderstanding = await db.all(
    `SELECT t.title AS concept, u.unit_number, ROUND(AVG(e.understanding_score), 2) AS score, COUNT(e.id) AS evaluations
     FROM evaluations e
     JOIN topics t ON t.id = e.topic_id
     JOIN units u ON u.id = e.unit_id
     WHERE e.user_id = ? AND e.is_current = 1
     GROUP BY t.id, t.title, u.unit_number, t.sort_order
     ORDER BY u.unit_number, t.sort_order`,
    [userId]
  );

  const units = await db.all(`SELECT id, unit_number, title FROM units ORDER BY sort_order`);
  const unitDistribution = [];
  const unitAverages = [];
  const practiceByUnit = [];

  for (const u of units) {
    const counts = await db.all(
      `SELECT understanding_score AS score, COUNT(*) AS c
       FROM evaluations WHERE user_id = ? AND unit_id = ? AND is_current = 1
       GROUP BY understanding_score`,
      [userId, u.id]
    );
    const map = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    counts.forEach((row) => { map[row.score] = Number(row.c); });
    unitDistribution.push({
      unit: `U${u.unit_number}`, unit_title: u.title,
      score5: map[5], score4: map[4], score3: map[3], score2: map[2], score1: map[1],
      total: map[5] + map[4] + map[3] + map[2] + map[1],
    });

    const r = await db.get(
      `SELECT ROUND(AVG(understanding_score), 2) AS avg_score, COUNT(*) AS evaluated_count
       FROM evaluations WHERE user_id = ? AND unit_id = ? AND is_current = 1`,
      [userId, u.id]
    );
    const comp = Number((await db.get(
      `SELECT COUNT(*) AS done FROM progress_records pr JOIN topics t ON t.id = pr.topic_id
       WHERE pr.user_id = ? AND t.unit_id = ? AND pr.status = 'completed'`,
      [userId, u.id]
    )).done || 0);
    const total = Number((await db.get(`SELECT COUNT(*) AS t FROM topics WHERE unit_id = ? AND is_published = 1`, [u.id])).t || 0);
    unitAverages.push({
      unit: `U${u.unit_number}`, unit_title: u.title,
      avg_understanding: Number(r.avg_score || 0),
      evaluated_count: Number(r.evaluated_count || 0),
      completion_pct: total ? Math.round((comp / total) * 100) : 0,
    });

    const pr = await db.get(
      `SELECT COUNT(*) AS attempted,
              COALESCE(SUM(CASE WHEN pa.is_correct = 1 THEN 1 ELSE 0 END), 0) AS correct,
              COALESCE(SUM(pa.marks_awarded), 0) AS marks
       FROM practice_attempts pa JOIN questions q ON q.id = pa.question_id
       WHERE pa.user_id = ? AND q.unit_id = ?`,
      [userId, u.id]
    );
    practiceByUnit.push({
      unit: `U${u.unit_number}`, attempted: Number(pr.attempted || 0),
      correct: Number(pr.correct || 0), marks: Number(pr.marks || 0),
    });
  }

  const progressTimeline = await db.all(
    `SELECT substr(created_at, 1, 10) AS date,
            COUNT(*) AS activities,
            SUM(CASE WHEN activity_type = 'concept_completed' THEN 1 ELSE 0 END) AS concepts_done
     FROM learning_activity WHERE user_id = ?
     GROUP BY substr(created_at, 1, 10)
     ORDER BY date ASC
     LIMIT 30`,
    [userId]
  );

  const strongConcepts = conceptUnderstanding.filter((c) => c.score >= 4);
  const weakConcepts = conceptUnderstanding.filter((c) => c.score > 0 && c.score < 3);

  const gamePerformance = await db.all(
    `SELECT g.title AS game, u.unit_number,
            COUNT(gs.id) AS attempts,
            ROUND(AVG(CASE WHEN gs.total_questions > 0 THEN (100.0 * gs.correct_count / gs.total_questions) ELSE 0 END), 1) AS accuracy,
            COALESCE(SUM(gs.xp_earned), 0) AS xp
     FROM game_sessions gs
     JOIN games g ON g.id = gs.game_id
     JOIN units u ON u.id = g.unit_id
     WHERE gs.user_id = ? AND gs.completed = 1
     GROUP BY g.id, g.title, u.unit_number`,
    [userId]
  );

  const recentActivity = await db.all(`SELECT * FROM learning_activity WHERE user_id = ? ORDER BY id DESC LIMIT 12`, [userId]);

  const recentFeedback = await db.all(
    `SELECT e.academic_marks, e.max_marks, e.understanding_score, e.strengths, e.improvement_areas, e.evaluated_at,
            u.unit_number, t.title AS topic_title, s.title AS submission_title, eu.full_name AS evaluator_name
     FROM evaluations e
     JOIN units u ON u.id = e.unit_id
     LEFT JOIN topics t ON t.id = e.topic_id
     LEFT JOIN submissions s ON s.id = e.submission_id
     JOIN users eu ON eu.id = e.evaluator_id
     WHERE e.user_id = ? AND e.is_current = 1
     ORDER BY e.evaluated_at DESC LIMIT 6`,
    [userId]
  );

  const suggestedRevision = await db.all(
    `SELECT t.id, t.slug, t.title, u.unit_number, ROUND(AVG(e.understanding_score), 1) AS avg_score
     FROM topics t
     JOIN units u ON u.id = t.unit_id
     LEFT JOIN evaluations e ON e.topic_id = t.id AND e.user_id = ? AND e.is_current = 1
     LEFT JOIN progress_records pr ON pr.topic_id = t.id AND pr.user_id = ?
     WHERE t.is_published = 1 AND (e.understanding_score < 3 OR pr.status IS NULL OR pr.status != 'completed')
     GROUP BY t.id, t.slug, t.title, u.unit_number, t.sort_order, e.understanding_score
     ORDER BY CASE WHEN e.understanding_score IS NOT NULL THEN 0 ELSE 1 END, avg_score ASC, u.unit_number ASC, t.sort_order ASC
     LIMIT 5`,
    [userId, userId]
  );

  res.json({
    summary: {
      total_units: totalUnits,
      total_concepts: totalConcepts,
      concepts_completed: conceptsCompleted,
      overall_progress_pct: totalConcepts ? Math.round((conceptsCompleted / totalConcepts) * 100) : 0,
      learning_time_minutes: Math.round(totalTimeSec / 60),
      questions_attempted: Number(practiceStats.attempted || 0),
      correct_answers: Number(practiceStats.correct || 0),
      practice_marks: Number(practiceStats.marks_awarded || 0),
      total_submissions: Number(subStats.total || 0),
      pending_evaluations: Number(subStats.pending || 0),
      average_understanding: evalAvgRow.avg_score,
      evaluated_count: Number(evalAvgRow.eval_count || 0),
      game_xp: req.user.xp_points,
      game_sessions: Number(gameStats.sessions || 0),
      game_accuracy: gameStats.total_q ? Math.round((Number(gameStats.correct) / Number(gameStats.total_q)) * 100) : null,
      achievements_count: achievements.length,
    },
    achievements,
    graphs: {
      concept_understanding: conceptUnderstanding,
      unit_distribution: unitDistribution,
      unit_averages: unitAverages,
      progress_timeline: progressTimeline,
      strong_vs_weak: [
        { category: 'Strong (4–5)', count: strongConcepts.length },
        { category: 'Average (3)', count: conceptUnderstanding.filter((c) => c.score >= 3 && c.score < 4).length },
        { category: 'Needs Focus (1–2)', count: weakConcepts.length },
      ],
      game_performance: gamePerformance,
      practice_by_unit: practiceByUnit,
    },
    strong_concepts: strongConcepts,
    weak_concepts: weakConcepts,
    recent_activity: recentActivity,
    recent_feedback: recentFeedback,
    suggested_revision: suggestedRevision,
  });
});

router.get('/faculty', requireAuth, requireRole('faculty', 'admin'), async (req, res) => {
  const unitFilter = req.query.unit_id ? Number(req.query.unit_id) : null;
  const studentFilter = req.query.student_id ? Number(req.query.student_id) : null;

  const evalConds = ['e.is_current = 1'];
  const evalParams = [];
  if (unitFilter) { evalConds.push('e.unit_id = ?'); evalParams.push(unitFilter); }
  if (studentFilter) { evalConds.push('e.user_id = ?'); evalParams.push(studentFilter); }
  const evalWhere = evalConds.join(' AND ');

  const totalStudents = Number((await db.get(`SELECT COUNT(*) AS c FROM users u JOIN roles r ON r.id = u.role_id WHERE r.name = 'student' AND u.is_active = 1`)).c || 0);
  const activeStudents = Number((await db.get(`SELECT COUNT(DISTINCT user_id) AS c FROM learning_activity WHERE created_at >= datetime('now', '-30 days')`)).c || 0);
  const totalUnits = Number((await db.get(`SELECT COUNT(*) AS c FROM units`)).c || 0);
  const totalConcepts = Number((await db.get(`SELECT COUNT(*) AS c FROM topics WHERE is_published = 1`)).c || 0);
  const pendingSubs = Number((await db.get(`SELECT COUNT(*) AS c FROM submissions WHERE status IN ('pending','in_review')`)).c || 0);
  const totalSubs = Number((await db.get(`SELECT COUNT(*) AS c FROM submissions`)).c || 0);

  const avgClassEval = await db.get(
    `SELECT ROUND(AVG(e.understanding_score), 2) AS avg_score, COUNT(*) AS eval_count, COUNT(DISTINCT e.user_id) AS students_evaluated
     FROM evaluations e WHERE ${evalWhere}`,
    evalParams
  );

  const units = await db.all(`SELECT id, unit_number, title FROM units ORDER BY sort_order`);
  const unitDistribution = [];
  const practiceAccuracy = [];

  for (const u of units) {
    const cond = studentFilter ? 'AND e.user_id = ?' : '';
    const params = studentFilter ? [u.id, studentFilter] : [u.id];
    const rows = await db.all(
      `SELECT e.understanding_score AS score, COUNT(*) AS c
       FROM evaluations e WHERE e.unit_id = ? AND e.is_current = 1 ${cond}
       GROUP BY e.understanding_score`,
      params
    );
    const map = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    rows.forEach((r) => { map[r.score] = Number(r.c); });
    const avgRow = await db.get(
      `SELECT ROUND(AVG(e.understanding_score), 2) AS avg_s, COUNT(DISTINCT e.user_id) AS stud_c
       FROM evaluations e WHERE e.unit_id = ? AND e.is_current = 1 ${cond}`,
      params
    );
    unitDistribution.push({
      unit: `U${u.unit_number}`, unit_title: u.title,
      score5: map[5], score4: map[4], score3: map[3], score2: map[2], score1: map[1],
      avg_understanding: Number(avgRow.avg_s || 0),
      students_evaluated: Number(avgRow.stud_c || 0),
    });

    const pa = await db.get(
      `SELECT COUNT(*) AS attempts,
              COALESCE(SUM(CASE WHEN pa.is_correct = 1 THEN 1 ELSE 0 END), 0) AS correct
       FROM practice_attempts pa JOIN questions q ON q.id = pa.question_id
       WHERE q.unit_id = ? AND pa.is_correct IS NOT NULL`,
      [u.id]
    );
    const attempts = Number(pa.attempts || 0);
    practiceAccuracy.push({
      unit: `U${u.unit_number}`, attempts,
      accuracy: attempts ? Math.round((Number(pa.correct || 0) / attempts) * 100) : 0,
    });
  }

  const conceptStats = await db.all(
    `SELECT t.id, t.title, u.unit_number, ROUND(AVG(e.understanding_score), 2) AS avg_score, COUNT(e.id) AS eval_count
     FROM evaluations e
     JOIN topics t ON t.id = e.topic_id
     JOIN units u ON u.id = e.unit_id
     WHERE ${evalWhere}
     GROUP BY t.id, t.title, u.unit_number
     ORDER BY avg_score ASC`,
    evalParams
  );

  const students = await db.all(
    `SELECT u.id, u.full_name, u.email, u.register_number, u.xp_points, u.last_login_at,
            (SELECT COUNT(*) FROM progress_records pr WHERE pr.user_id = u.id AND pr.status = 'completed') AS completed_concepts,
            (SELECT COUNT(*) FROM practice_attempts pa WHERE pa.user_id = u.id) AS practice_attempts,
            (SELECT ROUND(AVG(CASE WHEN is_correct = 1 THEN 100.0 ELSE 0.0 END), 1) FROM practice_attempts pa WHERE pa.user_id = u.id AND pa.is_correct IS NOT NULL) AS practice_accuracy,
            (SELECT ROUND(AVG(ev.understanding_score), 2) FROM evaluations ev WHERE ev.user_id = u.id AND ev.is_current = 1) AS avg_understanding,
            (SELECT COUNT(*) FROM evaluations ev WHERE ev.user_id = u.id AND ev.is_current = 1) AS eval_count,
            (SELECT COUNT(*) FROM submissions s WHERE s.user_id = u.id AND s.status = 'pending') AS pending_subs,
            (SELECT COUNT(*) FROM game_sessions gs WHERE gs.user_id = u.id AND gs.completed = 1) AS games_completed
     FROM users u JOIN roles r ON r.id = u.role_id
     WHERE r.name = 'student' AND u.is_active = 1
     ORDER BY u.full_name ASC`
  );

  const gameComparison = await db.all(
    `SELECT g.title AS game, u.unit_number, COUNT(gs.id) AS sessions,
            ROUND(AVG(CASE WHEN gs.total_questions > 0 THEN 100.0 * gs.correct_count / gs.total_questions ELSE 0 END), 1) AS avg_accuracy
     FROM games g
     JOIN units u ON u.id = g.unit_id
     LEFT JOIN game_sessions gs ON gs.game_id = g.id AND gs.completed = 1
     GROUP BY g.id, g.title, u.unit_number
     ORDER BY u.unit_number, g.id`
  );

  const supportNeeded = students.filter((s) => s.avg_understanding !== null && s.avg_understanding < 3);

  res.json({
    summary: {
      total_students: totalStudents, active_students: activeStudents,
      total_units: totalUnits, total_concepts: totalConcepts,
      total_submissions: totalSubs, pending_evaluations: pendingSubs,
      avg_understanding: avgClassEval.avg_score,
      evaluated_count: Number(avgClassEval.eval_count || 0),
      students_evaluated: Number(avgClassEval.students_evaluated || 0),
      support_needed_count: supportNeeded.length,
    },
    unit_distribution: unitDistribution,
    concept_stats: conceptStats,
    weak_concepts: conceptStats.filter((c) => c.avg_score < 3),
    students,
    support_needed: supportNeeded,
    game_comparison: gameComparison,
    practice_accuracy: practiceAccuracy,
  });
});

router.get('/admin', requireAuth, requireRole('admin'), async (_req, res) => {
  const byRole = await db.all(
    `SELECT r.name AS role, COUNT(u.id) AS count FROM roles r LEFT JOIN users u ON u.role_id = r.id GROUP BY r.id, r.name`
  );
  const counts = {
    units: Number((await db.get(`SELECT COUNT(*) AS c FROM units`)).c || 0),
    topics: Number((await db.get(`SELECT COUNT(*) AS c FROM topics`)).c || 0),
    videos: Number((await db.get(`SELECT COUNT(*) AS c FROM videos`)).c || 0),
    questions: Number((await db.get(`SELECT COUNT(*) AS c FROM questions`)).c || 0),
    games: Number((await db.get(`SELECT COUNT(*) AS c FROM games`)).c || 0),
    submissions: Number((await db.get(`SELECT COUNT(*) AS c FROM submissions`)).c || 0),
    evaluations: Number((await db.get(`SELECT COUNT(*) AS c FROM evaluations WHERE is_current = 1`)).c || 0),
    audit_logs: Number((await db.get(`SELECT COUNT(*) AS c FROM audit_logs`)).c || 0),
  };
  res.json({ users_by_role: byRole, counts });
});

module.exports = router;
