import "server-only";
import { getDb } from "@/lib/db";
import { notify } from "@/lib/notifications";

// Announcements from the center: one notice (and push message) per active student,
// either everyone or the members of one group.
export function sendAnnouncement({ authorId, group, text }) {
  const db = getDb();
  const students = group
    ? db
        .prepare(
          `SELECT u.id FROM group_students gs JOIN users u ON u.id = gs.student_id
           WHERE gs.group_id = ? AND u.is_active = 1`,
        )
        .pluck()
        .all(group.id)
    : db.prepare("SELECT id FROM users WHERE role = 'student' AND is_active = 1").pluck().all();

  return db.transaction(() => {
    const id = db
      .prepare("INSERT INTO announcements (author_id, group_id, group_name, text, recipients) VALUES (?, ?, ?, ?, ?)")
      .run(authorId, group?.id ?? null, group?.name ?? null, text, students.length).lastInsertRowid;
    const data = { text, group: group?.name ?? null };
    for (const studentId of students) notify(studentId, "announcement", String(id), { data });
    return students.length;
  })();
}

export function listAnnouncements(limit = 30) {
  return getDb()
    .prepare(
      `SELECT a.id, a.text, a.group_name, a.recipients, a.created_at, u.full_name AS author
       FROM announcements a LEFT JOIN users u ON u.id = a.author_id
       ORDER BY a.created_at DESC, a.id DESC LIMIT ?`,
    )
    .all(limit);
}
