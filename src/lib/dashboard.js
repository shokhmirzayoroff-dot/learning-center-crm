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

// First steps for a new (empty) center: is there a teacher, a group, a student in a group?
export function setupSteps() {
  const db = getDb();
  const count = (sql) => db.prepare(sql).pluck().get();
  return {
    teacher: count("SELECT COUNT(*) FROM users WHERE role = 'teacher' AND is_active = 1") > 0,
    group: count("SELECT COUNT(*) FROM groups") > 0,
    students: count("SELECT COUNT(*) FROM group_students") > 0,
  };
}
