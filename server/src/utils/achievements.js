const { getDb } = require('../db/connection');

function tryAwardAchievement(userId, code) {
  const db = getDb();
  const ach = db.prepare(`SELECT id, xp_bonus, title FROM achievements WHERE code = ?`).get(code);
  if (!ach) return null;
  const existing = db
    .prepare(`SELECT id FROM student_achievements WHERE user_id = ? AND achievement_id = ?`)
    .get(userId, ach.id);
  if (existing) return null;
  db.prepare(`INSERT INTO student_achievements (user_id, achievement_id) VALUES (?, ?)`).run(userId, ach.id);
  db.prepare(`UPDATE users SET xp_points = xp_points + ? WHERE id = ?`).run(ach.xp_bonus, userId);
  return ach;
}

function checkXpMilestone(userId) {
  const db = getDb();
  const u = db.prepare(`SELECT xp_points FROM users WHERE id = ?`).get(userId);
  if (u && u.xp_points >= 500) {
    return tryAwardAchievement(userId, 'SCHOLAR_500');
  }
  return null;
}

function checkUnitMastery(userId, unitId) {
  const db = getDb();
  const total = db.prepare(`SELECT COUNT(*) AS c FROM topics WHERE unit_id = ? AND is_published = 1`).get(unitId).c;
  const done = db
    .prepare(
      `SELECT COUNT(*) AS c FROM progress_records pr
       JOIN topics t ON t.id = pr.topic_id
       WHERE pr.user_id = ? AND t.unit_id = ? AND pr.status = 'completed'`
    )
    .get(userId, unitId).c;
  if (total > 0 && done >= total) {
    return tryAwardAchievement(userId, 'UNIT_MASTER');
  }
  return null;
}

module.exports = { tryAwardAchievement, checkXpMilestone, checkUnitMastery };
