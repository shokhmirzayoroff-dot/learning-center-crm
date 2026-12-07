import "server-only";
import { getDb } from "@/lib/db";

// Read-only queries for the dashboards. Phase 2 keeps them simple.

export function currentMonth() {
  return new Date().toISOString().slice(0, 7); // 'YYYY-MM'
}

export function countUsersByRole() {
  const rows = getDb()
    .prepare("SELECT role, COUNT(*) AS n FROM users WHERE is_active = 1 GROUP BY role")
    .all();
  return Object.fromEntries(rows.map((r) => [r.role, r.n]));
}

export function countGroups() {
  return getDb().prepare("SELECT COUNT(*) FROM groups").pluck().get();
}

export function countDebts(month) {
  return getDb()
    .prepare("SELECT COUNT(*) FROM payments WHERE month = ? AND status = 'debt'")
    .pluck()
    .get(month);
}

export function teacherGroups(teacherId) {
  return getDb()
    .prepare(
      `SELECT g.id, g.name,
              (SELECT COUNT(*) FROM group_students gs WHERE gs.group_id = g.id) AS students
       FROM groups g WHERE g.teacher_id = ? ORDER BY g.name`,
    )
    .all(teacherId);
}

export function studentGroups(studentId, month) {
  return getDb()
    .prepare(
      `SELECT g.id, g.name, t.full_name AS teacher, p.status AS payment_status
       FROM group_students gs
       JOIN groups g ON g.id = gs.group_id
       LEFT JOIN users t ON t.id = g.teacher_id
       LEFT JOIN payments p
         ON p.group_id = g.id AND p.student_id = gs.student_id AND p.month = ?
       WHERE gs.student_id = ?
       ORDER BY g.name`,
    )
    .all(month, studentId);
}
