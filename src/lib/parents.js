// Parent accounts. A parent is linked to every active student whose father's or
// mother's phone is the parent's own phone (same last 9 digits, see phoneKey).
// No link table: fixing a phone number on either side fixes the link.
// Plain module (no "server-only"): push.js uses it from the reminder timer too.
import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { getDb, phoneKey } from "./db/index.js";

export { phoneKey };

// Active students of a parent, by name.
export function childrenOf(parentId) {
  const db = getDb();
  const phone = db.prepare("SELECT phone FROM users WHERE id = ? AND role = 'parent'").pluck().get(parentId);
  const key = phoneKey(phone);
  if (!key) return [];
  return db
    .prepare(
      `SELECT id, full_name, username, photo_path FROM users
       WHERE role = 'student' AND is_active = 1
         AND (phone_key(father_phone) = @key OR phone_key(mother_phone) = @key)
       ORDER BY full_name`,
    )
    .all({ key });
}

// Parent accounts that see this student (active or not).
export function parentsOf(studentId) {
  const db = getDb();
  const s = db.prepare("SELECT father_phone, mother_phone FROM users WHERE id = ? AND role = 'student'").get(studentId);
  if (!s) return [];
  const keys = [phoneKey(s.father_phone), phoneKey(s.mother_phone)].filter(Boolean);
  if (!keys.length) return [];
  return db
    .prepare(
      `SELECT id, full_name, username, phone, is_active FROM users
       WHERE role = 'parent' AND phone_key(phone) IN (${keys.map(() => "?").join(",")})
       ORDER BY id`,
    )
    .all(...keys);
}

// Ids of the active parents to tell about something that happened to a student.
export function activeParentIds(studentId) {
  return parentsOf(studentId).filter((p) => p.is_active).map((p) => p.id);
}

export function isParentOf(parentId, studentId) {
  return childrenOf(parentId).some((c) => c.id === Number(studentId));
}

// A password nobody knows: the account exists, but the admin has to give a
// new password (setParentPassword) before the parent can sign in. Hashed once
// per process, so an Excel import of hundreds of students stays fast.
let locked;
const lockedHash = () => (locked ??= bcrypt.hashSync(crypto.randomBytes(24).toString("base64url"), 10));

// Makes sure the student's father has a parent account (one per phone number).
// Called whenever a student's details are saved. Returns the account or null.
export function ensureParentAccount(studentId) {
  const db = getDb();
  const s = db.prepare("SELECT full_name, father_phone FROM users WHERE id = ? AND role = 'student'").get(studentId);
  const key = phoneKey(s?.father_phone);
  if (!key) return null;
  const existing = db.prepare("SELECT id, username FROM users WHERE role = 'parent' AND phone_key(phone) = ? ORDER BY id").get(key);
  if (existing) return existing;
  // Username p<last 9 digits>, with a number added if someone already has it.
  let username = `p${key}`;
  for (let i = 2; db.prepare("SELECT 1 FROM users WHERE username = ?").get(username); i++) username = `p${key}-${i}`;
  const surname = s.full_name.split(/\s+/)[0];
  const id = db
    .prepare("INSERT INTO users (full_name, username, password_hash, role, phone) VALUES (?, ?, ?, 'parent', ?)")
    .run(`${surname} (ota-ona)`, username, lockedHash(), s.father_phone).lastInsertRowid;
  return { id, username };
}

// New one-time password for a parent (shown once to the admin, who passes it on).
export function setParentPassword(parentId) {
  const password = crypto.randomInt(10_000_000, 100_000_000).toString();
  getDb()
    .prepare("UPDATE users SET password_hash = ? WHERE id = ? AND role = 'parent'")
    .run(bcrypt.hashSync(password, 10), parentId);
  return password;
}

// The student themself, or one of their parents.
export function isSelfOrParent(user, studentId) {
  if (user.role === "student") return user.id === Number(studentId);
  return user.role === "parent" && isParentOf(user.id, studentId);
}

// Ref of a parent's copy of a student's notice (see notify()).
export const parentNoticeRef = (ref, studentId) => `${ref}@${studentId}`;
