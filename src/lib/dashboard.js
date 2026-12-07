import "server-only";
import { getDb } from "@/lib/db";

// Read-only queries for the dashboards. 

export { currentMonth } from "@/lib/dates";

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
