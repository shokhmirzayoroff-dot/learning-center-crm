import "server-only";
import { getDb } from "@/lib/db";
import { paymentSheet } from "@/lib/payments";
import { currentMonth, shiftMonth, today } from "@/lib/dates";

// Teaching reports for staff: attendance by group, teacher results, students at risk of leaving.

const range = (month) => [`${month}-01`, `${shiftMonth(month, 1)}-01`];
// Share of lessons the student came to (late counts as came), 0-100, or null.
const rate = (came, total) => (total ? Math.round((came / total) * 100) : null);

// Attendance of every group in the month, worst first, plus the students who missed most.
export function attendanceReport(month) {
  const db = getDb();
  const [from, to] = range(month);
  const groups = db
    .prepare(
      `SELECT g.id, g.name, t.full_name AS teacher,
              COUNT(DISTINCT a.lesson_date) AS lessons,
              SUM(a.status = 'present') AS present, SUM(a.status = 'late') AS late, SUM(a.status = 'absent') AS absent
       FROM attendance a
       JOIN groups g ON g.id = a.group_id
       LEFT JOIN users t ON t.id = g.teacher_id
       WHERE a.lesson_date >= ? AND a.lesson_date < ?
       GROUP BY g.id`,
    )
    .all(from, to)
    .map((g) => ({ ...g, rate: rate(g.present + g.late, g.present + g.late + g.absent) }))
    .sort((a, b) => a.rate - b.rate || a.name.localeCompare(b.name));
  const absentees = db
    .prepare(
      `SELECT u.id, u.full_name, u.photo_path, g.name AS group_name, COUNT(*) AS absent
       FROM attendance a
       JOIN users u ON u.id = a.student_id
       JOIN groups g ON g.id = a.group_id
       WHERE a.status = 'absent' AND a.lesson_date >= ? AND a.lesson_date < ?
       GROUP BY a.student_id, a.group_id HAVING COUNT(*) >= 2
       ORDER BY absent DESC, u.full_name LIMIT 15`,
    )
    .all(from, to);
  const totals = groups.reduce(
    (s, g) => ({ came: s.came + g.present + g.late, all: s.all + g.present + g.late + g.absent, lessons: s.lessons + g.lessons }),
    { came: 0, all: 0, lessons: 0 },
  );
  return { groups, absentees, rate: rate(totals.came, totals.all), lessons: totals.lessons };
}

// One row per active teacher: their groups, students, attendance, grades, homework and leavers in the month.
export function teacherReport(month) {
  const db = getDb();
  const [from, to] = range(month);
  const byTeacher = (sql, ...args) => new Map(db.prepare(sql).all(...args).map((r) => [r.teacher_id, r]));
  const base = db
    .prepare(
      `SELECT u.id AS teacher_id, u.full_name, u.photo_path,
              COUNT(DISTINCT g.id) AS groups,
              (SELECT COUNT(*) FROM group_students gs JOIN groups g2 ON g2.id = gs.group_id WHERE g2.teacher_id = u.id) AS students
       FROM users u LEFT JOIN groups g ON g.teacher_id = u.id
       WHERE u.role = 'teacher' AND u.is_active = 1
       GROUP BY u.id ORDER BY u.full_name`,
    )
    .all();
  const att = byTeacher(
    `SELECT g.teacher_id, SUM(a.status != 'absent') AS came, COUNT(*) AS marks, COUNT(DISTINCT a.group_id || a.lesson_date) AS lessons
     FROM attendance a JOIN groups g ON g.id = a.group_id
     WHERE a.lesson_date >= ? AND a.lesson_date < ? GROUP BY g.teacher_id`,
    from, to,
  );
  const grades = byTeacher(
    `SELECT g.teacher_id, ROUND(AVG(gr.score)) AS avg, COUNT(*) AS n
     FROM grades gr JOIN groups g ON g.id = gr.group_id
     WHERE gr.graded_at >= ? AND gr.graded_at < ? GROUP BY g.teacher_id`,
    from, to,
  );
  const homeworks = byTeacher(
    `SELECT g.teacher_id, COUNT(*) AS n FROM homeworks h JOIN groups g ON g.id = h.group_id
     WHERE h.created_at >= ? AND h.created_at < ? GROUP BY g.teacher_id`,
    from, to,
  );
  const left = byTeacher(
    `SELECT g.teacher_id, COUNT(*) AS n FROM enrollment_events e JOIN groups g ON g.id = e.group_id
     WHERE e.event = 'left' AND e.event_date >= ? AND e.event_date < ? GROUP BY g.teacher_id`,
    from, to,
  );
  return base.map((t) => {
    const a = att.get(t.teacher_id);
    return {
      ...t,
      lessons: a?.lessons ?? 0,
      attendance: a ? rate(a.came, a.marks) : null,
      avgGrade: grades.get(t.teacher_id)?.avg ?? null,
      gradeCount: grades.get(t.teacher_id)?.n ?? 0,
      homeworks: homeworks.get(t.teacher_id)?.n ?? 0,
      left: left.get(t.teacher_id)?.n ?? 0,
    };
  });
}

// Signals that a student may stop coming, looking at the last 30 days:
// low attendance (< 70%), missed the last 2 lessons, low grades (average < 60), unpaid debt.
export const RISK_SIGNALS = ["attendance", "missedLast", "grades", "debt"];

export function riskList() {
  const db = getDb();
  const d = new Date(`${today()}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 30);
  const since = d.toISOString().slice(0, 10);
  const students = new Map();
  const add = (row, signal, value) => {
    const s = students.get(row.student_id) ?? {
      id: row.student_id, full_name: row.full_name, photo_path: row.photo_path, phone: row.phone, groups: new Set(), signals: {},
    };
    s.groups.add(row.group_name);
    s.signals[signal] = value;
    students.set(row.student_id, s);
  };
  const who = `u.id AS student_id, u.full_name, u.photo_path, u.phone, g.name AS group_name`;
  const current = `JOIN group_students gs ON gs.group_id = a.group_id AND gs.student_id = a.student_id
       JOIN users u ON u.id = a.student_id AND u.is_active = 1 JOIN groups g ON g.id = a.group_id`;

  for (const r of db
    .prepare(
      `SELECT ${who}, SUM(a.status != 'absent') AS came, COUNT(*) AS marks
       FROM attendance a ${current}
       WHERE a.lesson_date >= ? GROUP BY a.student_id, a.group_id HAVING marks >= 3 AND came * 100 < marks * 70`,
    )
    .all(since)) add(r, "attendance", rate(r.came, r.marks));

  for (const r of db
    .prepare(
      `SELECT ${who} FROM (
         SELECT a.*, ROW_NUMBER() OVER (PARTITION BY a.student_id, a.group_id ORDER BY a.lesson_date DESC) AS n
         FROM attendance a WHERE a.lesson_date >= ?
       ) a ${current}
       WHERE a.n <= 2 GROUP BY a.student_id, a.group_id HAVING COUNT(*) = 2 AND SUM(a.status = 'absent') = 2`,
    )
    .all(since)) add(r, "missedLast", 2);

  for (const r of db
    .prepare(
      `SELECT ${who}, CAST(AVG(gr.score) AS INTEGER) AS avg
       FROM grades gr
       JOIN group_students gs ON gs.group_id = gr.group_id AND gs.student_id = gr.student_id
       JOIN users u ON u.id = gr.student_id AND u.is_active = 1 JOIN groups g ON g.id = gr.group_id
       WHERE gr.graded_at >= ? GROUP BY gr.student_id, gr.group_id HAVING COUNT(*) >= 2 AND AVG(gr.score) < 60`,
    )
    .all(since)) add(r, "grades", r.avg);

  // Debt of this month (after the payment window) or of last month.
  for (const month of [currentMonth(), shiftMonth(currentMonth(), -1)]) {
    for (const r of paymentSheet({ month, status: "debt" })) {
      add(r, "debt", ((students.get(r.student_id)?.signals.debt) ?? 0) + r.owed);
    }
  }

  return [...students.values()]
    .map((s) => ({ ...s, groups: [...s.groups], score: Object.keys(s.signals).length }))
    .sort((a, b) => b.score - a.score || a.full_name.localeCompare(b.full_name));
}
