import "server-only";
import { getDb } from "@/lib/db";

// Read-only data for the student's own dashboard.

export function studentGroups(studentId, month) {
  const db = getDb();
  // Groups that ended before this month are left out. A group that starts later,
  // or a 100% discount, owes nothing for this month.
  const groups = db
    .prepare(
      `SELECT g.id, g.name, MAX(g.monthly_fee - gs.discount, 0) AS monthly_fee, gs.discount, t.full_name AS teacher,
              COALESCE(p.status, CASE WHEN MAX(g.monthly_fee - gs.discount, 0) = 0 THEN 'paid'
                                      WHEN substr(g.start_date, 1, 7) > @month THEN 'pending' END) AS payment_status,
              p.amount AS paid_amount, p.method, p.paid_at,
              CASE WHEN p.status = 'paid' THEN 0
                   WHEN p.status = 'partial' THEN MAX(MAX(g.monthly_fee - gs.discount, 0) - p.amount, 0)
                   WHEN p.id IS NULL AND substr(g.start_date, 1, 7) > @month THEN 0
                   ELSE COALESCE(p.amount, MAX(g.monthly_fee - gs.discount, 0)) END AS owed
       FROM group_students gs
       JOIN groups g ON g.id = gs.group_id
       LEFT JOIN users t ON t.id = g.teacher_id
       LEFT JOIN payments p ON p.group_id = g.id AND p.student_id = gs.student_id AND p.month = @month
       WHERE gs.student_id = @studentId AND (g.end_date IS NULL OR substr(g.end_date, 1, 7) >= @month)
       ORDER BY g.name`,
    )
    .all({ month, studentId });
  const schedule = db
    .prepare(
      `SELECT s.group_id, s.weekday, s.start_time, s.end_time, g.name AS group_name
       FROM group_schedules s
       JOIN group_students gs ON gs.group_id = s.group_id AND gs.student_id = ?
       JOIN groups g ON g.id = s.group_id
       ORDER BY s.weekday, s.start_time`,
    )
    .all(studentId);
  return { groups, schedule };
}

// limit -1 = all rows (SQLite).
export function studentAttendance(studentId, limit = 15) {
  const db = getDb();
  const recent = db
    .prepare(
      `SELECT a.lesson_date, a.status, g.name AS group_name, l.topic, l.notes
       FROM attendance a JOIN groups g ON g.id = a.group_id
       LEFT JOIN lessons l ON l.group_id = a.group_id AND l.lesson_date = a.lesson_date
       WHERE a.student_id = ? ORDER BY a.lesson_date DESC LIMIT ?`,
    )
    .all(studentId, limit);
  const totals = Object.fromEntries(
    db
      .prepare("SELECT status, COUNT(*) AS n FROM attendance WHERE student_id = ? GROUP BY status")
      .all(studentId)
      .map((r) => [r.status, r.n]),
  );
  return { recent, totals };
}

// Homeworks of the student's current groups, newest first, with their grade if any.
export function studentHomeworks(studentId, limit = -1) {
  return getDb()
    .prepare(
      `SELECT h.id, h.title, h.description, h.due_date, h.file_name, g.name AS group_name,
              (SELECT score FROM grades gr WHERE gr.homework_id = h.id AND gr.student_id = ?
               ORDER BY gr.graded_at DESC LIMIT 1) AS score
       FROM homeworks h
       JOIN group_students gs ON gs.group_id = h.group_id AND gs.student_id = ?
       JOIN groups g ON g.id = h.group_id
       ORDER BY h.created_at DESC, h.id DESC LIMIT ?`,
    )
    .all(studentId, studentId, limit);
}

export function studentGrades(studentId, limit = -1) {
  return getDb()
    .prepare(
      `SELECT gr.score, gr.comment, gr.graded_at, g.id AS group_id, g.name AS group_name, h.title AS homework
       FROM grades gr
       JOIN groups g ON g.id = gr.group_id
       LEFT JOIN homeworks h ON h.id = gr.homework_id
       WHERE gr.student_id = ? ORDER BY gr.graded_at DESC, gr.id DESC LIMIT ?`,
    )
    .all(studentId, limit);
}

// Payment records of the last months (paid, partial and debt), newest first.
export function studentPayments(studentId, limit = -1) {
  return getDb()
    .prepare(
      `SELECT p.id, p.month, p.amount, p.status, p.method, p.paid_at, g.name AS group_name
       FROM payments p JOIN groups g ON g.id = p.group_id
       WHERE p.student_id = ? ORDER BY p.month DESC, g.name LIMIT ?`,
    )
    .all(studentId, limit);
}
