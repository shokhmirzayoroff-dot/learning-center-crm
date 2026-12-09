import "server-only";
import bcrypt from "bcryptjs";
import { getDb } from "@/lib/db";
import { addStudent } from "@/lib/groups";
import { saveProfileDetails } from "@/lib/users";
import { LEAD_SOURCE_LIST, LEAD_STATUS_LIST } from "@/lib/validation";

// Leads: people who called or came in and may become students.
// new → contacted → trial (trial lesson booked) → won (became a student) or lost.
export const LEAD_STATUSES = LEAD_STATUS_LIST;
export const LEAD_SOURCES = LEAD_SOURCE_LIST;

const LEAD_FIELDS = `l.id, l.full_name, l.phone, l.course, l.source, l.status, l.trial_date, l.group_id,
  l.student_id, l.note, l.created_at, l.updated_at, g.name AS group_name, c.full_name AS created_by_name`;

export function listLeads({ status, q }) {
  const where = [];
  const args = [];
  if (status) {
    where.push("l.status = ?");
    args.push(status);
  }
  if (q) {
    where.push("(LOWER(l.full_name) LIKE ? OR l.phone LIKE ? OR LOWER(COALESCE(l.course, '')) LIKE ?)");
    const like = `%${q.toLowerCase()}%`;
    args.push(like, `%${q}%`, like);
  }
  return getDb()
    .prepare(
      `SELECT ${LEAD_FIELDS} FROM leads l
       LEFT JOIN groups g ON g.id = l.group_id LEFT JOIN users c ON c.id = l.created_by
       ${where.length ? `WHERE ${where.join(" AND ")}` : ""}
       ORDER BY CASE l.status WHEN 'won' THEN 1 WHEN 'lost' THEN 1 ELSE 0 END, l.updated_at DESC, l.id DESC`,
    )
    .all(...args);
}

// { new: 3, contacted: 1, ... } for the filter tabs and the home card.
export function leadCounts() {
  const counts = Object.fromEntries(LEAD_STATUSES.map((s) => [s, 0]));
  for (const r of getDb().prepare("SELECT status, COUNT(*) AS n FROM leads GROUP BY status").all()) counts[r.status] = r.n;
  return counts;
}

export function getLead(id) {
  return getDb()
    .prepare(
      `SELECT ${LEAD_FIELDS} FROM leads l
       LEFT JOIN groups g ON g.id = l.group_id LEFT JOIN users c ON c.id = l.created_by WHERE l.id = ?`,
    )
    .get(id);
}

export function createLead(v, createdBy) {
  return getDb()
    .prepare(
      `INSERT INTO leads (full_name, phone, course, source, status, trial_date, group_id, note, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(v.full_name, v.phone, v.course, v.source, v.status, v.trial_date, v.group_id, v.note, createdBy).lastInsertRowid;
}

export function updateLead(id, v) {
  getDb()
    .prepare(
      `UPDATE leads SET full_name = ?, phone = ?, course = ?, source = ?, status = ?, trial_date = ?, group_id = ?,
              note = ?, updated_at = datetime('now') WHERE id = ?`,
    )
    .run(v.full_name, v.phone, v.course, v.source, v.status, v.trial_date, v.group_id, v.note, id);
}

// Makes the lead a student: new student account (name and phone from the lead),
// added to the group if one is chosen, lead marked "won". Returns the student id.
// Throws SQLITE_CONSTRAINT_UNIQUE when the username is taken.
export function convertLead(lead, { username, password, groupId }) {
  const db = getDb();
  return db.transaction(() => {
    const studentId = db
      .prepare("INSERT INTO users (full_name, username, password_hash, role) VALUES (?, ?, ?, 'student')")
      .run(lead.full_name, username, bcrypt.hashSync(password, 10)).lastInsertRowid;
    saveProfileDetails(studentId, { phone: lead.phone, birth_date: null, address: null, father_phone: null, mother_phone: null });
    if (groupId) addStudent(groupId, studentId);
    db.prepare(
      "UPDATE leads SET status = 'won', student_id = ?, group_id = COALESCE(?, group_id), updated_at = datetime('now') WHERE id = ?",
    ).run(studentId, groupId, lead.id);
    return studentId;
  })();
}
