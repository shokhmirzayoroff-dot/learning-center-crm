import "server-only";
import { notFound } from "next/navigation";
import { getDb } from "@/lib/db";
import { shiftDate, today, weekdayOf } from "@/lib/dates";
import { requireUser } from "@/lib/auth";
import { getGroup } from "@/lib/groups";
import { toId } from "@/lib/format";

// Every teacher page and action starts here: the user must be a teacher
// and the group must be assigned to them. Otherwise the page is "not found".
export async function requireTeacherGroup(groupIdValue) {
  const user = await requireUser(["teacher"]);
  const group = getGroup(toId(groupIdValue));
  if (!group || group.teacher_id !== user.id) notFound();
  return { user, group };
}

export function teacherGroupsWithSchedule(teacherId) {
  const db = getDb();
  const groups = db
    .prepare(
      `SELECT g.id, g.name,
              (SELECT COUNT(*) FROM group_students gs WHERE gs.group_id = g.id) AS student_count,
              (SELECT COUNT(*) FROM homeworks h WHERE h.group_id = g.id) AS homework_count
       FROM groups g WHERE g.teacher_id = ? ORDER BY g.name`,
    )
    .all(teacherId);
  const schedule = db
    .prepare(
      `SELECT s.group_id, s.weekday, s.start_time, s.end_time
       FROM group_schedules s JOIN groups g ON g.id = s.group_id
       WHERE g.teacher_id = ? ORDER BY s.weekday, s.start_time`,
    )
    .all(teacherId);
  return groups.map((g) => ({ ...g, schedule: schedule.filter((s) => s.group_id === g.id) }));
}

export function isStudentInGroup(groupId, studentId) {
  return Boolean(
    getDb().prepare("SELECT 1 FROM group_students WHERE group_id = ? AND student_id = ?").get(groupId, studentId),
  );
}

// ---- Attendance ----

// Students of the group with their status on one date (null = not marked yet).
export function attendanceSheet(groupId, date) {
  return getDb()
    .prepare(
      `SELECT u.id, u.full_name, u.photo_path, a.status
       FROM group_students gs
       JOIN users u ON u.id = gs.student_id
       LEFT JOIN attendance a
         ON a.group_id = gs.group_id AND a.student_id = gs.student_id AND a.lesson_date = ?
       WHERE gs.group_id = ?
       ORDER BY u.full_name`,
    )
    .all(date, groupId);
}

// Insert or update: one row per group + student + date (UNIQUE in the schema).
export function saveAttendance(groupId, date, marks) {
  const db = getDb();
  const upsert = db.prepare(
    `INSERT INTO attendance (group_id, student_id, lesson_date, status) VALUES (?, ?, ?, ?)
     ON CONFLICT (group_id, student_id, lesson_date) DO UPDATE SET status = excluded.status`,
  );
  db.transaction(() => {
    for (const { studentId, status } of marks) upsert.run(groupId, studentId, date, status);
  })();
}

// Last lesson dates with counts, newest first.
export function recentAttendanceDates(groupId, limit = 10) {
  return getDb()
    .prepare(
      `SELECT a.lesson_date,
              SUM(a.status = 'present') AS present,
              SUM(a.status = 'late') AS late,
              SUM(a.status = 'absent') AS absent,
              (SELECT topic FROM lessons l WHERE l.group_id = a.group_id AND l.lesson_date = a.lesson_date) AS topic
       FROM attendance a WHERE a.group_id = ?
       GROUP BY a.lesson_date ORDER BY a.lesson_date DESC LIMIT ?`,
    )
    .all(groupId, limit);
}

// ---- Lesson topics ----

export function getLesson(groupId, date) {
  return getDb().prepare("SELECT topic, notes FROM lessons WHERE group_id = ? AND lesson_date = ?").get(groupId, date);
}

// Saves the topic and notes of a lesson; both empty removes the row.
export function saveLesson(groupId, date, topic, notes) {
  const db = getDb();
  if (!topic && !notes) {
    db.prepare("DELETE FROM lessons WHERE group_id = ? AND lesson_date = ?").run(groupId, date);
    return;
  }
  db.prepare(
    `INSERT INTO lessons (group_id, lesson_date, topic, notes) VALUES (?, ?, ?, ?)
     ON CONFLICT (group_id, lesson_date) DO UPDATE SET topic = excluded.topic, notes = excluded.notes, updated_at = datetime('now')`,
  ).run(groupId, date, topic, notes);
}

// ---- Homeworks ----

export function listHomeworks(groupId) {
  return getDb()
    .prepare(
      `SELECT id, title, description, due_date, created_at, file_name
       FROM homeworks WHERE group_id = ?
       ORDER BY COALESCE(due_date, created_at) DESC, id DESC`,
    )
    .all(groupId);
}

export function getHomework(groupId, homeworkId) {
  return getDb()
    .prepare("SELECT id, title, description, due_date, file_path, file_name FROM homeworks WHERE id = ? AND group_id = ?")
    .get(homeworkId, groupId);
}

// ---- Grades ----

export function listGrades(groupId) {
  return getDb()
    .prepare(
      `SELECT gr.id, gr.score, gr.comment, gr.graded_at, u.full_name AS student, h.title AS homework
       FROM grades gr
       JOIN users u ON u.id = gr.student_id
       LEFT JOIN homeworks h ON h.id = gr.homework_id
       WHERE gr.group_id = ?
       ORDER BY gr.graded_at DESC, gr.id DESC`,
    )
    .all(groupId);
}

// A student gets one grade per homework: grading the same homework again updates it.
// Grades without a homework (oral answer, test, ...) are always added.
export function saveGrade(groupId, { student_id, homework_id, score, comment }) {
  const db = getDb();
  const existing =
    homework_id &&
    db
      .prepare("SELECT id FROM grades WHERE group_id = ? AND student_id = ? AND homework_id = ?")
      .get(groupId, student_id, homework_id);

  if (existing) {
    db.prepare("UPDATE grades SET score = ?, comment = ?, graded_at = datetime('now') WHERE id = ?").run(
      score,
      comment,
      existing.id,
    );
    return "updated";
  }
  db.prepare(
    "INSERT INTO grades (group_id, student_id, homework_id, score, comment) VALUES (?, ?, ?, ?, ?)",
  ).run(groupId, student_id, homework_id, score, comment);
  return "created";
}

// Numbers for the teacher's home: students, lessons per week, attendance of the
// last 30 days and which groups already have today's attendance marked.
export function teacherStats(teacherId, date, since) {
  const db = getDb();
  const students = db
    .prepare(
      `SELECT COUNT(DISTINCT gs.student_id) FROM group_students gs
       JOIN groups g ON g.id = gs.group_id WHERE g.teacher_id = ?`,
    )
    .pluck()
    .get(teacherId);
  const att = db
    .prepare(
      `SELECT COUNT(*) AS total, COUNT(CASE WHEN a.status != 'absent' THEN 1 END) AS came
       FROM attendance a JOIN groups g ON g.id = a.group_id
       WHERE g.teacher_id = ? AND a.lesson_date >= ?`,
    )
    .get(teacherId, since);
  const marked = db
    .prepare(
      `SELECT DISTINCT a.group_id FROM attendance a JOIN groups g ON g.id = a.group_id
       WHERE g.teacher_id = ? AND a.lesson_date = ?`,
    )
    .pluck()
    .all(teacherId, date);
  return {
    students,
    attendancePercent: att.total ? Math.round((att.came / att.total) * 100) : null,
    markedToday: new Set(marked),
  };
}

// ---- Lesson days ----
// Attendance is taken only on the group's lesson days (weekdays of its timetable).
// A group without a timetable accepts any day; a day that already has marks
// stays editable even if the timetable changed later.

export function lessonWeekdays(groupId) {
  return getDb().prepare("SELECT DISTINCT weekday FROM group_schedules WHERE group_id = ? ORDER BY weekday").pluck().all(groupId);
}

export function canTakeAttendance(groupId, date) {
  const days = lessonWeekdays(groupId);
  if (days.length === 0 || days.includes(weekdayOf(date))) return true;
  return !!getDb().prepare("SELECT 1 FROM attendance WHERE group_id = ? AND lesson_date = ? LIMIT 1").get(groupId, date);
}

// The latest lesson days up to today (newest first), at most `count`, within 5 weeks.
export function lastLessonDays(groupId, count = 4) {
  const days = lessonWeekdays(groupId);
  const list = [];
  if (days.length === 0) return list;
  for (let i = 0; i < 35 && list.length < count; i++) {
    const date = shiftDate(today(), -i);
    if (days.includes(weekdayOf(date))) list.push(date);
  }
  return list;
}
