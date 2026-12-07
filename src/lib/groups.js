import "server-only";
import { getDb } from "@/lib/db";

export function listGroups() {
  const db = getDb();
  const groups = db
    .prepare(
      `SELECT g.id, g.name, g.monthly_fee, t.full_name AS teacher,
              (SELECT COUNT(*) FROM group_students gs WHERE gs.group_id = g.id) AS student_count
       FROM groups g LEFT JOIN users t ON t.id = g.teacher_id
       ORDER BY g.name`,
    )
    .all();
  const schedules = db
    .prepare("SELECT group_id, weekday, start_time, end_time FROM group_schedules ORDER BY weekday, start_time")
    .all();
  return groups.map((g) => ({ ...g, schedule: schedules.filter((s) => s.group_id === g.id) }));
}

export function getGroup(id) {
  return getDb().prepare("SELECT id, name, teacher_id, monthly_fee FROM groups WHERE id = ?").get(id);
}

export function getGroupSchedule(groupId) {
  return getDb()
    .prepare("SELECT id, weekday, start_time, end_time FROM group_schedules WHERE group_id = ? ORDER BY weekday, start_time")
    .all(groupId);
}

export function getGroupStudents(groupId) {
  return getDb()
    .prepare(
      `SELECT u.id, u.full_name, u.username, u.phone, u.is_active, u.photo_path, gs.joined_at
       FROM group_students gs JOIN users u ON u.id = gs.student_id
       WHERE gs.group_id = ? ORDER BY u.full_name`,
    )
    .all(groupId);
}

// Active students who are not in the group yet.
export function getAvailableStudents(groupId) {
  return getDb()
    .prepare(
      `SELECT id, full_name, username FROM users
       WHERE role = 'student' AND is_active = 1
         AND id NOT IN (SELECT student_id FROM group_students WHERE group_id = ?)
       ORDER BY full_name`,
    )
    .all(groupId);
}

export function isActiveUser(id, role) {
  return Boolean(getDb().prepare("SELECT 1 FROM users WHERE id = ? AND role = ? AND is_active = 1").get(id, role));
}

// Used by both admins and teachers. Callers check access first.
export function addStudent(groupId, studentId) {
  getDb().prepare("INSERT OR IGNORE INTO group_students (group_id, student_id) VALUES (?, ?)").run(groupId, studentId);
}

export function removeStudent(groupId, studentId) {
  getDb().prepare("DELETE FROM group_students WHERE group_id = ? AND student_id = ?").run(groupId, studentId);
}
