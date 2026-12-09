import "server-only";
import { getDb } from "@/lib/db";
import { today } from "@/lib/dates";

export function listGroups() {
  const db = getDb();
  const groups = db
    .prepare(
      `SELECT g.id, g.name, g.monthly_fee, g.room, g.capacity, g.start_date, g.end_date, t.full_name AS teacher,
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
  return getDb()
    .prepare("SELECT id, name, teacher_id, monthly_fee, room, capacity, start_date, end_date FROM groups WHERE id = ?")
    .get(id);
}

export function getGroupSchedule(groupId) {
  return getDb()
    .prepare("SELECT id, weekday, start_time, end_time FROM group_schedules WHERE group_id = ? ORDER BY weekday, start_time")
    .all(groupId);
}

export function getGroupStudents(groupId) {
  return getDb()
    .prepare(
      `SELECT u.id, u.full_name, u.username, u.phone, u.is_active, u.photo_path, gs.joined_at, gs.discount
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
// Membership changes are logged in enrollment_events for the monthly report.
const logEvent = (groupId, studentId, event) =>
  getDb()
    .prepare("INSERT INTO enrollment_events (group_id, student_id, event, event_date) VALUES (?, ?, ?, ?)")
    .run(groupId, studentId, event, today());

export const LEAVE_REASONS = ["left", "graduated"];

export function addStudent(groupId, studentId) {
  const { changes } = getDb()
    .prepare("INSERT OR IGNORE INTO group_students (group_id, student_id, joined_at) VALUES (?, ?, ?)")
    .run(groupId, studentId, today());
  if (changes) logEvent(groupId, studentId, "joined");
}

// reason: "left" (stopped studying) or "graduated" (finished the course).
export function removeStudent(groupId, studentId, reason) {
  const { changes } = getDb()
    .prepare("DELETE FROM group_students WHERE group_id = ? AND student_id = ?")
    .run(groupId, studentId);
  if (changes) logEvent(groupId, studentId, LEAVE_REASONS.includes(reason) ? reason : "left");
}

// Monthly discount (UZS) for one student in one group; 0 removes it.
export function setDiscount(groupId, studentId, amount) {
  getDb().prepare("UPDATE group_students SET discount = ? WHERE group_id = ? AND student_id = ?").run(amount, groupId, studentId);
}

// True when the group has a capacity and that many students already.
export function isGroupFull(groupId) {
  const g = getDb()
    .prepare("SELECT capacity, (SELECT COUNT(*) FROM group_students WHERE group_id = groups.id) AS n FROM groups WHERE id = ?")
    .get(groupId);
  return Boolean(g?.capacity && g.n >= g.capacity);
}

// Moves a student to another group today (logged as transfer_out / transfer_in,
// not as leaving or joining the center). The discount does not move along.
export function transferStudent(fromGroupId, toGroupId, studentId) {
  const db = getDb();
  db.transaction(() => {
    const { changes } = db.prepare("DELETE FROM group_students WHERE group_id = ? AND student_id = ?").run(fromGroupId, studentId);
    if (!changes) return;
    logEvent(fromGroupId, studentId, "transfer_out");
    db.prepare("INSERT OR IGNORE INTO group_students (group_id, student_id, joined_at) VALUES (?, ?, ?)").run(toGroupId, studentId, today());
    logEvent(toGroupId, studentId, "transfer_in");
  })();
}

// Every lesson time of every group, with teacher and room (for the center timetable).
export function centerSchedule() {
  return getDb()
    .prepare(
      `SELECT s.id, s.group_id, s.weekday, s.start_time, s.end_time, g.name AS group_name, g.room,
              g.teacher_id, t.full_name AS teacher,
              (SELECT COUNT(*) FROM group_students gs WHERE gs.group_id = g.id) AS student_count
       FROM group_schedules s JOIN groups g ON g.id = s.group_id LEFT JOIN users t ON t.id = g.teacher_id
       WHERE g.end_date IS NULL OR g.end_date >= date('now')
       ORDER BY s.weekday, s.start_time, g.name`,
    )
    .all();
}

// Lessons of other groups at an overlapping time on the same weekday that share
// the teacher or the room. `slot` = { weekday, start_time, end_time }.
export function findConflicts(group, slot) {
  if (!group.teacher_id && !group.room) return [];
  return getDb()
    .prepare(
      `SELECT g.name AS group_name, s.start_time, s.end_time, t.full_name AS teacher, g.room,
              (g.teacher_id = ?) AS same_teacher, (g.room IS NOT NULL AND g.room = ?) AS same_room
       FROM group_schedules s JOIN groups g ON g.id = s.group_id LEFT JOIN users t ON t.id = g.teacher_id
       WHERE g.id != ? AND s.weekday = ? AND s.start_time < ? AND s.end_time > ?
         AND (g.teacher_id = ? OR (g.room IS NOT NULL AND g.room = ?))
         AND (g.end_date IS NULL OR g.end_date >= date('now'))`,
    )
    .all(group.teacher_id, group.room, group.id, slot.weekday, slot.end_time, slot.start_time, group.teacher_id, group.room);
}

// Each overlapping pair of lessons that share a teacher or a room, as a set of
// schedule ids, for highlighting on the timetable.
export function conflictIds(lessons) {
  const ids = new Set();
  for (let i = 0; i < lessons.length; i++) {
    for (let j = i + 1; j < lessons.length; j++) {
      const a = lessons[i], b = lessons[j];
      if (a.weekday !== b.weekday || a.group_id === b.group_id) continue;
      if (!(a.start_time < b.end_time && b.start_time < a.end_time)) continue;
      if ((a.teacher_id && a.teacher_id === b.teacher_id) || (a.room && a.room === b.room)) {
        ids.add(a.id);
        ids.add(b.id);
      }
    }
  }
  return ids;
}

// Deactivating a student: takes them out of every group (logged as "left") and
// remembers those groups in users.left_groups for a later one-click restore.
export function removeFromAllGroups(studentId) {
  const db = getDb();
  db.transaction(() => {
    const groupIds = db.prepare("SELECT group_id FROM group_students WHERE student_id = ?").pluck().all(studentId);
    for (const groupId of groupIds) removeStudent(groupId, studentId, "left");
    db.prepare("UPDATE users SET left_groups = ? WHERE id = ?").run(groupIds.length ? JSON.stringify(groupIds) : null, studentId);
  })();
}

// The groups saved by removeFromAllGroups(), with whether each can take the
// student back now: { id, name, ok, why: null | "full" | "ended" | "missing" }.
export function groupsToRestore(user) {
  let ids = [];
  try {
    ids = JSON.parse(user.left_groups ?? "[]");
  } catch {
    ids = [];
  }
  const now = today();
  return ids.map((id) => {
    const group = getGroup(id);
    if (!group) return { id, name: `#${id}`, ok: false, why: "missing" };
    const why = group.end_date && group.end_date < now ? "ended" : isGroupFull(id) ? "full" : null;
    return { id, name: group.name, ok: !why, why };
  });
}

// Puts a reactivated student back into the saved groups that still have room.
export function restoreGroups(user) {
  const list = groupsToRestore(user);
  for (const g of list) if (g.ok) addStudent(g.id, user.id);
  getDb().prepare("UPDATE users SET left_groups = NULL WHERE id = ?").run(user.id);
  return list;
}
