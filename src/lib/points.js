import "server-only";
import { getDb } from "@/lib/db";
import { PAYMENT_DUE_DAY } from "@/lib/due";
import { notify } from "@/lib/notifications";
import { shiftMonth } from "@/lib/dates";

// How points are earned. They are counted from the records, so a changed
// attendance mark or grade changes the points too.
export const POINT_RULES = { present: 2, late: 1, grade90: 10, grade75: 5, grade60: 2, payment: 20 };
const R = POINT_RULES;
const DUE = String(PAYMENT_DUE_DAY).padStart(2, "0");

// The 4 sources as SQL, each giving (student_id, pts) for an optional group and date range.
// Filters: group_id, from / to ('YYYY-MM-DD', to is exclusive), student_id.
function sources({ groupId, month, studentId } = {}) {
  const from = month ? `${month}-01` : null;
  const to = month ? `${shiftMonth(month, 1)}-01` : null;
  const f = (col, dateCol) => {
    const where = [];
    const args = [];
    if (groupId) { where.push(`${col}group_id = ?`); args.push(groupId); }
    if (studentId) { where.push(`${col}student_id = ?`); args.push(studentId); }
    if (from && dateCol) { where.push(`${dateCol} >= ? AND ${dateCol} < ?`); args.push(from, to); }
    return { sql: where.length ? ` AND ${where.join(" AND ")}` : "", args };
  };
  const a = f("", "lesson_date");
  const g = f("", "graded_at");
  const b = f("", "created_at");
  const pWhere = [];
  const pArgs = [];
  if (groupId) { pWhere.push("group_id = ?"); pArgs.push(groupId); }
  if (studentId) { pWhere.push("student_id = ?"); pArgs.push(studentId); }
  if (month) { pWhere.push("month = ?"); pArgs.push(month); }
  return {
    attendance: {
      sql: `SELECT student_id, SUM(CASE status WHEN 'present' THEN ${R.present} WHEN 'late' THEN ${R.late} ELSE 0 END) AS pts
            FROM attendance WHERE 1${a.sql} GROUP BY student_id`,
      args: a.args,
    },
    grades: {
      sql: `SELECT student_id, SUM(CASE WHEN score >= 90 THEN ${R.grade90} WHEN score >= 75 THEN ${R.grade75} WHEN score >= 60 THEN ${R.grade60} ELSE 0 END) AS pts
            FROM grades WHERE 1${g.sql} GROUP BY student_id`,
      args: g.args,
    },
    payments: {
      // A month paid in full by its due day.
      sql: `SELECT student_id, COUNT(*) * ${R.payment} AS pts FROM payments
            WHERE status = 'paid' AND paid_at <= month || '-${DUE}'${pWhere.length ? ` AND ${pWhere.join(" AND ")}` : ""}
            GROUP BY student_id`,
      args: pArgs,
    },
    bonus: {
      sql: `SELECT student_id, SUM(points) AS pts FROM point_bonuses WHERE 1${b.sql} GROUP BY student_id`,
      args: b.args,
    },
  };
}

// Points of one student: where they came from, spent on rewards, and what is left.
export function studentPoints(studentId) {
  const db = getDb();
  const parts = {};
  for (const [key, q] of Object.entries(sources({ studentId }))) {
    parts[key] = db.prepare(q.sql).get(...q.args)?.pts ?? 0;
  }
  const earned = Object.values(parts).reduce((s, v) => s + v, 0);
  const spent = db
    .prepare("SELECT COALESCE(SUM(cost), 0) FROM reward_requests WHERE student_id = ? AND status IN ('pending', 'given')")
    .pluck()
    .get(studentId);
  return { parts, earned, spent, balance: earned - spent };
}

// Points earned in one month (optionally in one group), for every student: Map(studentId -> points).
export function monthPoints(month, groupId) {
  const db = getDb();
  const total = new Map();
  for (const q of Object.values(sources({ month, groupId }))) {
    for (const r of db.prepare(q.sql).all(...q.args)) total.set(r.student_id, (total.get(r.student_id) ?? 0) + r.pts);
  }
  return total;
}

// Ranked list for a month. groupId: students of that group; none: all active students (top `limit`).
export function rating(month, groupId, limit = -1) {
  const db = getDb();
  const points = monthPoints(month, groupId);
  const students = groupId
    ? db
        .prepare(
          `SELECT u.id, u.full_name, u.photo_path FROM group_students gs JOIN users u ON u.id = gs.student_id
           WHERE gs.group_id = ? AND u.is_active = 1`,
        )
        .all(groupId)
    : db.prepare("SELECT id, full_name, photo_path FROM users WHERE role = 'student' AND is_active = 1").all();
  const rows = students
    .map((s) => ({ ...s, points: points.get(s.id) ?? 0 }))
    .sort((a, b) => b.points - a.points || a.full_name.localeCompare(b.full_name));
  // Same points = same place.
  rows.forEach((r, i) => (r.place = i > 0 && rows[i - 1].points === r.points ? rows[i - 1].place : i + 1));
  return limit > 0 ? rows.slice(0, limit) : rows;
}

export function addBonus({ studentId, groupId, points, reason, createdBy }) {
  const id = getDb()
    .prepare("INSERT INTO point_bonuses (student_id, group_id, points, reason, created_by) VALUES (?, ?, ?, ?, ?)")
    .run(studentId, groupId, points, reason, createdBy).lastInsertRowid;
  notify(studentId, "points_bonus", String(id), { data: { points, reason } });
}

export function groupBonuses(groupId, limit = 20) {
  return getDb()
    .prepare(
      `SELECT b.id, b.points, b.reason, b.created_at, u.full_name FROM point_bonuses b JOIN users u ON u.id = b.student_id
       WHERE b.group_id = ? ORDER BY b.id DESC LIMIT ?`,
    )
    .all(groupId, limit);
}

// ---- Rewards ----

export function listRewards({ activeOnly = false } = {}) {
  return getDb()
    .prepare(
      `SELECT r.*, (SELECT COUNT(*) FROM reward_requests q WHERE q.reward_id = r.id AND q.status = 'given') AS given
       FROM rewards r ${activeOnly ? "WHERE r.is_active = 1" : ""} ORDER BY r.is_active DESC, r.cost, r.name`,
    )
    .all();
}

export function getReward(id) {
  return getDb().prepare("SELECT * FROM rewards WHERE id = ?").get(id);
}

// Student asks for a reward. Returns an i18n error key or null.
export function requestReward(studentId, rewardId, studentName) {
  const db = getDb();
  return db.transaction(() => {
    const reward = getReward(rewardId);
    if (!reward || !reward.is_active) return "rewards.errors.notFound";
    if (reward.stock === 0) return "rewards.errors.outOfStock";
    if (studentPoints(studentId).balance < reward.cost) return "rewards.errors.notEnough";
    const id = db
      .prepare("INSERT INTO reward_requests (reward_id, student_id, cost) VALUES (?, ?, ?)")
      .run(reward.id, studentId, reward.cost).lastInsertRowid;
    // Kept aside while waiting, so two students can't take the last one.
    if (reward.stock != null) db.prepare("UPDATE rewards SET stock = stock - 1 WHERE id = ?").run(reward.id);
    const staff = db.prepare("SELECT id FROM users WHERE role IN ('admin', 'super_admin') AND is_active = 1").pluck().all();
    for (const userId of staff) notify(userId, "reward_request", String(id), { data: { student: studentName, text: reward.name } });
    return null;
  })();
}

export function listRewardRequests(status) {
  return getDb()
    .prepare(
      `SELECT q.*, r.name AS reward_name, u.full_name, u.photo_path, d.full_name AS decided_by_name
       FROM reward_requests q JOIN rewards r ON r.id = q.reward_id JOIN users u ON u.id = q.student_id
       LEFT JOIN users d ON d.id = q.decided_by
       WHERE q.status = ? ORDER BY q.id ${status === "pending" ? "ASC" : "DESC"}`,
    )
    .all(status);
}

export function studentRewardRequests(studentId) {
  return getDb()
    .prepare(
      `SELECT q.*, r.name AS reward_name FROM reward_requests q JOIN rewards r ON r.id = q.reward_id
       WHERE q.student_id = ? ORDER BY q.id DESC LIMIT 20`,
    )
    .all(studentId);
}

export function pendingRewardCount() {
  return getDb().prepare("SELECT COUNT(*) FROM reward_requests WHERE status = 'pending'").pluck().get();
}

// given = handed over; rejected = points back (and the item back in stock). Returns false if already decided.
export function decideRewardRequest(id, status, staffId, reason = null) {
  const db = getDb();
  return db.transaction(() => {
    const q = db
      .prepare("SELECT q.*, r.name AS reward_name, r.stock FROM reward_requests q JOIN rewards r ON r.id = q.reward_id WHERE q.id = ?")
      .get(id);
    if (!q || q.status !== "pending") return false;
    db.prepare("UPDATE reward_requests SET status = ?, reason = ?, decided_by = ?, decided_at = datetime('now') WHERE id = ?")
      .run(status, reason, staffId, id);
    if (status === "rejected" && q.stock != null) db.prepare("UPDATE rewards SET stock = stock + 1 WHERE id = ?").run(q.reward_id);
    db.prepare("DELETE FROM notifications WHERE kind = 'reward_request' AND ref = ?").run(String(id));
    notify(q.student_id, status === "given" ? "reward_given" : "reward_rejected", String(id), {
      data: { text: q.reward_name, reason },
    });
    return true;
  })();
}

// ---- Certificates ----

// Facts for a course certificate, or null when the student never studied in the group.
export function certificateData(groupId, studentId) {
  const db = getDb();
  const base = db
    .prepare(
      `SELECT u.id AS student_id, u.full_name, g.id AS group_id, g.name AS group_name, g.start_date, g.end_date, t.full_name AS teacher,
              (SELECT MIN(event_date) FROM enrollment_events WHERE group_id = g.id AND student_id = u.id AND event IN ('joined', 'transfer_in')) AS joined,
              (SELECT MAX(event_date) FROM enrollment_events WHERE group_id = g.id AND student_id = u.id AND event = 'graduated') AS graduated,
              EXISTS (SELECT 1 FROM group_students WHERE group_id = g.id AND student_id = u.id) AS current
       FROM users u, groups g LEFT JOIN users t ON t.id = g.teacher_id
       WHERE u.id = ? AND g.id = ? AND u.role = 'student'`,
    )
    .get(studentId, groupId);
  if (!base || (!base.current && !base.graduated)) return null;
  const att = db
    .prepare("SELECT SUM(status != 'absent') AS came, COUNT(*) AS n FROM attendance WHERE group_id = ? AND student_id = ?")
    .get(groupId, studentId);
  const grade = db.prepare("SELECT ROUND(AVG(score)) FROM grades WHERE group_id = ? AND student_id = ?").pluck().get(groupId, studentId);
  return {
    ...base,
    lessons: att.n,
    attendance: att.n ? Math.round((att.came / att.n) * 100) : null,
    avgGrade: grade,
  };
}

// Groups the student finished (graduated), for their certificate links.
export function graduatedGroups(studentId) {
  return getDb()
    .prepare(
      `SELECT g.id, g.name, MAX(e.event_date) AS date FROM enrollment_events e JOIN groups g ON g.id = e.group_id
       WHERE e.student_id = ? AND e.event = 'graduated' GROUP BY g.id ORDER BY date DESC`,
    )
    .all(studentId);
}
