import "server-only";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

// Action names, grouped for the filter on the log page.
export const AUDIT_GROUPS = {
  users: ["user_create", "user_update", "user_activate", "user_deactivate", "user_import", "parent_password", "login"],
  groups: ["group_create", "group_update", "schedule_add", "schedule_remove", "student_add", "student_remove", "student_transfer", "discount_set"],
  payments: ["payment_save", "refund_add", "claim_confirm", "claim_reject"],
  teaching: ["attendance_save", "homework_create", "homework_update", "homework_delete", "grade_save", "grade_delete", "bonus_add"],
  other: ["lead_create", "lead_update", "lead_convert", "announcement_send", "reward_create", "reward_update", "reward_give", "reward_reject", "backup_create", "promo_create", "promo_update", "promo_delete", "event_create", "event_update", "event_delete"],
};
export const AUDIT_ACTIONS = Object.values(AUDIT_GROUPS).flat();

const NAME_SQL = {
  user: "SELECT full_name FROM users WHERE id = ?",
  group: "SELECT name FROM groups WHERE id = ?",
};

// Writes one log line for the signed-in user (or `actor` when given, e.g. at login).
// target: { type: "user" | "group" | ..., id, name? } — the name is looked up for users and groups.
// Never breaks the action: a failed log write is only printed.
export async function audit(action, target = {}, details = null, actor = null) {
  try {
    const user = actor ?? (await getCurrentUser());
    const db = getDb();
    const name = target.name ?? (NAME_SQL[target.type] && target.id ? db.prepare(NAME_SQL[target.type]).pluck().get(target.id) : null);
    db.prepare(
      `INSERT INTO audit_log (actor_id, actor_name, actor_role, action, target_type, target_id, target_name, details)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      user?.id ?? null, user?.full_name ?? null, user?.role ?? null, action,
      target.type ?? null, target.id ?? null, name ?? null, details ? JSON.stringify(details) : null,
    );
  } catch (e) {
    console.error("[audit]", e);
  }
}

// Filtered log, newest first. filters: { actorId, group (key of AUDIT_GROUPS), from, to ('YYYY-MM-DD'), q }.
export function listAudit({ actorId, group, from, to, q } = {}) {
  const where = [];
  const args = [];
  if (actorId) { where.push("actor_id = ?"); args.push(actorId); }
  if (AUDIT_GROUPS[group]) {
    where.push(`action IN (${AUDIT_GROUPS[group].map(() => "?").join(", ")})`);
    args.push(...AUDIT_GROUPS[group]);
  }
  if (from) { where.push("created_at >= ?"); args.push(`${from} 00:00:00`); }
  if (to) { where.push("created_at < date(?, '+1 day')"); args.push(to); }
  if (q) {
    where.push("(target_name LIKE ? OR actor_name LIKE ? OR details LIKE ?)");
    args.push(`%${q}%`, `%${q}%`, `%${q}%`);
  }
  return getDb()
    .prepare(`SELECT * FROM audit_log ${where.length ? `WHERE ${where.join(" AND ")}` : ""} ORDER BY id DESC LIMIT 5000`)
    .all(...args)
    .map((r) => ({ ...r, details: r.details ? JSON.parse(r.details) : {} }));
}

// People who appear in the log (for the filter).
export function auditActors() {
  return getDb()
    .prepare("SELECT actor_id AS id, MAX(actor_name) AS name, MAX(actor_role) AS role FROM audit_log WHERE actor_id IS NOT NULL GROUP BY actor_id ORDER BY name")
    .all();
}
