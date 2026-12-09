import "server-only";
import { getDb } from "@/lib/db";
import { currentMonth, shiftMonth } from "@/lib/dates";
import { pushNotice } from "@/lib/push";
import { activeParentIds, parentNoticeRef } from "@/lib/parents";

// In-app notifications. notify() is the single place that creates them,
// and it also sends them as push messages (src/lib/push.js).
// One notice per user + kind + ref. With refresh, an existing notice is
// updated and shown as new again (e.g. a payment marked paid a second time).
export function notify(userId, kind, ref, { data = null, refresh = false } = {}) {
  const json = data && JSON.stringify(data);
  const sql = refresh
    ? `INSERT INTO notifications (user_id, kind, ref, data) VALUES (?, ?, ?, ?)
       ON CONFLICT (user_id, kind, ref)
       DO UPDATE SET data = excluded.data, created_at = datetime('now'), read_at = NULL`
    : "INSERT OR IGNORE INTO notifications (user_id, kind, ref, data) VALUES (?, ?, ?, ?)";
  const changed = getDb().prepare(sql).run(userId, kind, ref, json).changes;
  // Also to the user's phones / browsers that allowed notifications (not awaited).
  if (changed) pushNotice(userId, { kind, ref, data: data ?? {} });
  // A student's parents get their own copy, marked with the child's name.
  for (const copy of parentCopies(userId, kind, ref, data)) notify(copy.userId, kind, copy.ref, { data: copy.data, refresh });
}

// Copies of a student's notice for their parents ([] for anyone else).
// The ref gets "@<studentId>" so two children's notices don't collide; an
// announcement keeps its ref, so a parent of two students gets it once.
function parentCopies(userId, kind, ref, data) {
  const parents = activeParentIds(userId);
  if (!parents.length) return [];
  const child = kind === "announcement" ? null : getDb().prepare("SELECT full_name FROM users WHERE id = ?").pluck().get(userId);
  return parents.map((parentId) => ({
    userId: parentId,
    ref: kind === "announcement" ? ref : parentNoticeRef(ref, userId),
    data: child ? { ...(data ?? {}), child } : data,
  }));
}

// Once a month is over, its report notice is created for the super admin.
// Runs on page loads (no cron needed); UNIQUE makes repeated calls harmless.
export function ensureMonthlyReportNotice(userId) {
  notify(userId, "monthly_report", shiftMonth(currentMonth(), -1));
}

// Roles that see the notification bell.
export const NOTIFIED_ROLES = ["super_admin", "admin", "student", "parent"];

export { noticeLink } from "@/lib/notice-text";

const parse = (row) => ({ ...row, data: row.data ? JSON.parse(row.data) : {} });

export function unreadCount(userId) {
  return getDb().prepare("SELECT COUNT(*) FROM notifications WHERE user_id = ? AND read_at IS NULL").pluck().get(userId);
}

export function listNotifications(userId, limit = 50) {
  return getDb()
    .prepare("SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC, id DESC LIMIT ?")
    .all(userId, limit)
    .map(parse);
}

export function getNotification(id, userId) {
  return getDb().prepare("SELECT * FROM notifications WHERE id = ? AND user_id = ?").get(id, userId);
}

export function markRead(userId, id = null) {
  getDb()
    .prepare(
      `UPDATE notifications SET read_at = datetime('now')
       WHERE user_id = ? AND read_at IS NULL AND (? IS NULL OR id = ?)`,
    )
    .run(userId, id, id);
}
