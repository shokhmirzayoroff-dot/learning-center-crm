import "server-only";
import { getDb } from "@/lib/db";
import { manageableRoles } from "@/lib/permissions";

// Role-aware search for the magnifier on the home screens.
// Each role only finds what it may open: staff → users they manage and all groups,
// teacher → own groups and their students, student → own groups and homework.

export const MIN_QUERY = 2;
const LIMIT = 10;

// "50%_off" -> "%50\%\_off%" (user text is matched literally)
const like = (q) => `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;

export function search(user, query) {
  const q = query.trim();
  if (q.length < MIN_QUERY) return null;
  const db = getDb();
  const p = like(q);

  if (user.role === "super_admin" || user.role === "admin") {
    const roles = manageableRoles(user.role);
    const users = db
      .prepare(
        `SELECT id, full_name, username, phone, role, photo_path, is_active FROM users
         WHERE role IN (${roles.map(() => "?").join(",")})
           AND (full_name LIKE ? ESCAPE '\\' OR username LIKE ? ESCAPE '\\' OR phone LIKE ? ESCAPE '\\')
         ORDER BY is_active DESC, full_name LIMIT ?`,
      )
      .all(...roles, p, p, p, LIMIT);
    const groups = db
      .prepare(
        `SELECT g.id, g.name, t.full_name AS teacher,
                (SELECT COUNT(*) FROM group_students gs WHERE gs.group_id = g.id) AS student_count
         FROM groups g LEFT JOIN users t ON t.id = g.teacher_id
         WHERE g.name LIKE ? ESCAPE '\\' OR t.full_name LIKE ? ESCAPE '\\'
         ORDER BY g.name LIMIT ?`,
      )
      .all(p, p, LIMIT);
    return {
      students: users.filter((u) => u.role === "student"),
      staff: users.filter((u) => u.role !== "student"),
      groups,
    };
  }

  if (user.role === "teacher") {
    const groups = db
      .prepare(
        `SELECT g.id, g.name, (SELECT COUNT(*) FROM group_students gs WHERE gs.group_id = g.id) AS student_count
         FROM groups g WHERE g.teacher_id = ? AND g.name LIKE ? ESCAPE '\\' ORDER BY g.name LIMIT ?`,
      )
      .all(user.id, p, LIMIT);
    const students = db
      .prepare(
        `SELECT u.id, u.full_name, u.username, u.phone, u.photo_path, g.id AS group_id, g.name AS group_name
         FROM group_students gs
         JOIN groups g ON g.id = gs.group_id AND g.teacher_id = ?
         JOIN users u ON u.id = gs.student_id
         WHERE u.full_name LIKE ? ESCAPE '\\' OR u.username LIKE ? ESCAPE '\\' OR u.phone LIKE ? ESCAPE '\\'
         ORDER BY u.full_name LIMIT ?`,
      )
      .all(user.id, p, p, p, LIMIT);
    return { groups, students };
  }

  // student
  const groups = db
    .prepare(
      `SELECT g.id, g.name, t.full_name AS teacher
       FROM group_students gs JOIN groups g ON g.id = gs.group_id LEFT JOIN users t ON t.id = g.teacher_id
       WHERE gs.student_id = ? AND (g.name LIKE ? ESCAPE '\\' OR t.full_name LIKE ? ESCAPE '\\')
       ORDER BY g.name LIMIT ?`,
    )
    .all(user.id, p, p, LIMIT);
  const homeworks = db
    .prepare(
      `SELECT h.id, h.title, h.due_date, g.name AS group_name
       FROM homeworks h
       JOIN group_students gs ON gs.group_id = h.group_id AND gs.student_id = ?
       JOIN groups g ON g.id = h.group_id
       WHERE h.title LIKE ? ESCAPE '\\' OR h.description LIKE ? ESCAPE '\\'
       ORDER BY h.created_at DESC LIMIT ?`,
    )
    .all(user.id, p, p, LIMIT);
  return { groups, homeworks };
}
