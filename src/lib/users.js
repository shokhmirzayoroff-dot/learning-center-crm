import "server-only";
import { getDb } from "@/lib/db";
import { ensureParentAccount } from "@/lib/parents";

const USER_FIELDS =
  "id, full_name, phone, username, role, is_active, created_at, photo_path, birth_date, address, father_phone, mother_phone, left_groups";

// List users with optional text search, role and status filters.
// `roles` limits the result to the roles the current user may manage.
export function listUsers({ roles, q, role, status }) {
  const where = [`role IN (${roles.map(() => "?").join(",")})`];
  const args = [...roles];

  if (role) {
    where.push("role = ?");
    args.push(role);
  }
  if (status === "active" || status === "inactive") {
    where.push("is_active = ?");
    args.push(status === "active" ? 1 : 0);
  }
  // Students / teachers without the required address or father's phone (see missingDetails).
  if (status === "incomplete") {
    where.push(`is_active = 1 AND ((role IN ('student', 'teacher') AND COALESCE(address, '') = '')
      OR (role = 'student' AND COALESCE(father_phone, '') = ''))`);
  }
  if (q) {
    where.push("(full_name LIKE ? OR username LIKE ? OR phone LIKE ?)");
    const like = `%${q}%`;
    args.push(like, like, like);
  }

  return getDb()
    .prepare(`SELECT ${USER_FIELDS} FROM users WHERE ${where.join(" AND ")} ORDER BY full_name`)
    .all(...args);
}

export function getUser(id) {
  return getDb().prepare(`SELECT ${USER_FIELDS} FROM users WHERE id = ?`).get(id);
}

export function listActiveByRole(role) {
  return getDb()
    .prepare("SELECT id, full_name, username FROM users WHERE role = ? AND is_active = 1 ORDER BY full_name")
    .all(role);
}

// Contact and personal details (see readProfileDetails in validation.js).
export function saveProfileDetails(userId, v) {
  getDb()
    .prepare(
      `UPDATE users SET phone = ?, birth_date = ?, address = ?, father_phone = ?, mother_phone = ?
       WHERE id = ?`,
    )
    .run(v.phone, v.birth_date, v.address, v.father_phone, v.mother_phone, userId);
  // A student's father gets a parent account (only once per phone number).
  if (v.father_phone) ensureParentAccount(userId);
}
