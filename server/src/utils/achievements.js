const db = require('../db/connection');

async function tryAwardAchievement(userId, code) {
  const ach = await db.get(`SELECT id, xp_bonus, title FROM achievements WHERE code = ?`, [code]);
  if (!ach) return null;
  const existing = await db.get(
    `SELECT id FROM student_achievements WHERE user_id = ? AND achievement_id = ?`,
    [Number(userId), Number(ach.id)]
  );
  if (existing) return null;
  await db.run(
    `INSERT INTO student_achievements (user_id, achievement_id) VALUES (?, ?) ON CONFLICT DO NOTHING`,
    [Number(userId), Number(ach.id)]
  );
  await db.run(`UPDATE users SET xp_points = xp_points + ? WHERE id = ?`, [Number(ach.xp_bonus), Number(userId)]);
  return ach;
}

async function checkXpMilestone(userId) {
  const u = await db.get(`SELECT xp_points FROM users WHERE id = ?`, [Number(userId)]);
  if (u && Number(u.xp_points) >= 500) {
    return tryAwardAchievement(userId, 'SCHOLAR_500');
  }
  return null;
}

async function checkUnitMastery(userId, unitId) {
  const totalRow = await db.get(`SELECT COUNT(*) AS c FROM topics WHERE unit_id = ? AND is_published = 1`, [Number(unitId)]);
  const doneRow = await db.get(
    `SELECT COUNT(*) AS c FROM progress_records pr
     JOIN topics t ON t.id = pr.topic_id
     WHERE pr.user_id = ? AND t.unit_id = ? AND pr.status = 'completed'`,
    [Number(userId), Number(unitId)]
  );
  const total = Number(totalRow?.c || 0);
  const done = Number(doneRow?.c || 0);
  if (total > 0 && done >= total) {
    return tryAwardAchievement(userId, 'UNIT_MASTER');
  }
  return null;
}

module.exports = { tryAwardAchievement, checkXpMilestone, checkUnitMastery };
