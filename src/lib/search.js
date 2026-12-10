import "server-only";
import { getDb } from "@/lib/db";
import { manageableRoles } from "@/lib/permissions";

// Role-aware search for the magnifier. Finds names AND the work around them:
// groups, teachers, homework, grades, payments, lesson days, attendance.
// Each role only finds what it may open:
//   staff   → users they manage, all groups, payments
//   teacher → own groups, their students, own homework and grades
//   student → own groups and teachers, homework, grades, payments, lesson days
// `weekdays` / `methods`: day numbers (1–7) and payment method codes whose name
// in the current language matches the query ("Dushanba", "Naqd"...).

export const MIN_QUERY = 2;
const LIMIT = 8;

// User text is matched literally: "50%_" -> "%50\%\_%"
const like = (q) => `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
const L = (col) => `${col} LIKE ? ESCAPE '\\'`;
const inList = (list) => list.map(() => "?").join(",") || "NULL";

export function search(user, query, { weekdays = [], methods = [] } = {}) {
  const q = query.trim();
  if (q.length < MIN_QUERY) return null;
  const db = getDb();
  const p = like(q);

  if (user.role === "super_admin" || user.role === "admin") {
    const roles = manageableRoles(user.role);
    const users = db
      .prepare(
        `SELECT id, full_name, username, phone, role, photo_path, is_active,
                (SELECT GROUP_CONCAT(g.name, ', ') FROM group_students gs JOIN groups g ON g.id = gs.group_id
                 WHERE gs.student_id = users.id) AS group_names
         FROM users
         WHERE role IN (${inList(roles)})
           AND (${L("full_name")} OR ${L("username")} OR ${L("phone")} OR ${L("father_phone")} OR ${L("mother_phone")}
                OR id IN (SELECT gs.student_id FROM group_students gs JOIN groups g ON g.id = gs.group_id WHERE ${L("g.name")}))
         ORDER BY is_active DESC, full_name LIMIT ?`,
      )
      .all(...roles, p, p, p, p, p, p, LIMIT * 2);
    const groups = db
      .prepare(
        `SELECT g.id, g.name, t.full_name AS teacher,
                (SELECT COUNT(*) FROM group_students gs WHERE gs.group_id = g.id) AS student_count
         FROM groups g LEFT JOIN users t ON t.id = g.teacher_id
         WHERE ${L("g.name")} OR ${L("t.full_name")} OR g.id IN (SELECT group_id FROM group_schedules WHERE weekday IN (${inList(weekdays)}))
         ORDER BY g.name LIMIT ?`,
      )
      .all(p, p, ...weekdays, LIMIT);
    const payments = db
      .prepare(
        `SELECT p.month, p.amount, p.status, p.method, p.paid_at, u.full_name, g.id AS group_id, g.name AS group_name
         FROM payments p JOIN users u ON u.id = p.student_id JOIN groups g ON g.id = p.group_id
         WHERE ${L("u.full_name")} OR ${L("g.name")} OR ${L("p.month")} OR ${L("p.note")} OR p.method IN (${inList(methods)})
         ORDER BY p.month DESC, u.full_name LIMIT ?`,
      )
      .all(p, p, p, p, ...methods, LIMIT);
    return {
      students: users.filter((u) => u.role === "student").slice(0, LIMIT),
      parents: users.filter((u) => u.role === "parent").slice(0, LIMIT),
      staff: users.filter((u) => u.role !== "student" && u.role !== "parent").slice(0, LIMIT),
      groups,
      payments,
    };
  }

  if (user.role === "teacher") {
    const groups = db
      .prepare(
        `SELECT g.id, g.name, (SELECT COUNT(*) FROM group_students gs WHERE gs.group_id = g.id) AS student_count
         FROM groups g WHERE g.teacher_id = ?
           AND (${L("g.name")} OR g.id IN (SELECT group_id FROM group_schedules WHERE weekday IN (${inList(weekdays)})))
         ORDER BY g.name LIMIT ?`,
      )
      .all(user.id, p, ...weekdays, LIMIT);
    const students = db
      .prepare(
        `SELECT u.id, u.full_name, u.username, u.phone, u.photo_path, g.id AS group_id, g.name AS group_name
         FROM group_students gs
         JOIN groups g ON g.id = gs.group_id AND g.teacher_id = ?
         JOIN users u ON u.id = gs.student_id
         WHERE ${L("u.full_name")} OR ${L("u.username")} OR ${L("u.phone")} OR ${L("u.father_phone")} OR ${L("u.mother_phone")} OR ${L("g.name")}
         ORDER BY u.full_name LIMIT ?`,
      )
      .all(user.id, p, p, p, p, p, p, LIMIT);
    const homeworks = db
      .prepare(
        `SELECT h.id, h.title, h.due_date, g.id AS group_id, g.name AS group_name
         FROM homeworks h JOIN groups g ON g.id = h.group_id AND g.teacher_id = ?
         WHERE ${L("h.title")} OR ${L("h.description")} OR ${L("h.due_date")}
         ORDER BY h.created_at DESC LIMIT ?`,
      )
      .all(user.id, p, p, p, LIMIT);
    const grades = db
      .prepare(
        `SELECT gr.score, gr.comment, gr.graded_at, u.full_name, h.title AS homework, g.id AS group_id, g.name AS group_name
         FROM grades gr
         JOIN groups g ON g.id = gr.group_id AND g.teacher_id = ?
         JOIN users u ON u.id = gr.student_id
         LEFT JOIN homeworks h ON h.id = gr.homework_id
         WHERE ${L("u.full_name")} OR ${L("h.title")} OR ${L("gr.comment")}
         ORDER BY gr.graded_at DESC LIMIT ?`,
      )
      .all(user.id, p, p, p, LIMIT);
    return { groups, students, homeworks, grades };
  }

  // student: only their own things
  const groups = db
    .prepare(
      `SELECT g.id, g.name, t.full_name AS teacher
       FROM group_students gs JOIN groups g ON g.id = gs.group_id LEFT JOIN users t ON t.id = g.teacher_id
       WHERE gs.student_id = ? AND (${L("g.name")} OR ${L("t.full_name")})
       ORDER BY g.name LIMIT ?`,
    )
    .all(user.id, p, p, LIMIT);
  const lessons = db
    .prepare(
      `SELECT s.weekday, s.start_time, s.end_time, g.name AS group_name
       FROM group_schedules s
       JOIN group_students gs ON gs.group_id = s.group_id AND gs.student_id = ?
       JOIN groups g ON g.id = s.group_id
       WHERE s.weekday IN (${inList(weekdays)}) OR ${L("s.start_time")}
       ORDER BY s.weekday, s.start_time LIMIT ?`,
    )
    .all(user.id, ...weekdays, p, LIMIT);
  const homeworks = db
    .prepare(
      `SELECT h.id, h.title, h.due_date, g.name AS group_name
       FROM homeworks h
       JOIN group_students gs ON gs.group_id = h.group_id AND gs.student_id = ?
       JOIN groups g ON g.id = h.group_id
       WHERE ${L("h.title")} OR ${L("h.description")} OR ${L("g.name")} OR ${L("h.due_date")}
       ORDER BY h.created_at DESC LIMIT ?`,
    )
    .all(user.id, p, p, p, p, LIMIT);
  const grades = db
    .prepare(
      `SELECT gr.score, gr.comment, gr.graded_at, h.title AS homework, g.name AS group_name
       FROM grades gr JOIN groups g ON g.id = gr.group_id LEFT JOIN homeworks h ON h.id = gr.homework_id
       WHERE gr.student_id = ? AND (${L("h.title")} OR ${L("gr.comment")} OR ${L("g.name")} OR ${L("gr.graded_at")})
       ORDER BY gr.graded_at DESC LIMIT ?`,
    )
    .all(user.id, p, p, p, p, LIMIT);
  const payments = db
    .prepare(
      `SELECT p.month, p.amount, p.status, p.method, p.paid_at, g.name AS group_name
       FROM payments p JOIN groups g ON g.id = p.group_id
       WHERE p.student_id = ? AND (${L("p.month")} OR ${L("g.name")} OR p.method IN (${inList(methods)}))
       ORDER BY p.month DESC LIMIT ?`,
    )
    .all(user.id, p, p, ...methods, LIMIT);
  return { groups, lessons, homeworks, grades, payments };
}
