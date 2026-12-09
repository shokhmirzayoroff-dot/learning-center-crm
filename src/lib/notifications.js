import "server-only";
import { getDb } from "@/lib/db";
import { currentMonth, shiftMonth } from "@/lib/dates";

// In-app notifications. notify() is the single place that creates them,
// so web push (PWA phase) can be added here later.
// One notice per user + kind + ref. With refresh, an existing notice is
// updated and shown as new again (e.g. a payment marked paid a second time).
export function notify(userId, kind, ref, { data = null, refresh = false } = {}) {
  const json = data && JSON.stringify(data);
  const sql = refresh
    ? `INSERT INTO notifications (user_id, kind, ref, data) VALUES (?, ?, ?, ?)
       ON CONFLICT (user_id, kind, ref)
       DO UPDATE SET data = excluded.data, created_at = datetime('now'), read_at = NULL`
    : "INSERT OR IGNORE INTO notifications (user_id, kind, ref, data) VALUES (?, ?, ?, ?)";
  getDb().prepare(sql).run(userId, kind, ref, json);
}

// Once a month is over, its report notice is created for the super admin.
// Runs on page loads (no cron needed); UNIQUE makes repeated calls harmless.
export function ensureMonthlyReportNotice(userId) {
  notify(userId, "monthly_report", shiftMonth(currentMonth(), -1));
}

// Roles that see the notification bell.
export const NOTIFIED_ROLES = ["super_admin", "student"];

// Where a notice leads when opened.
export function noticeLink(notice) {
  if (notice.kind === "monthly_report") return `/super-admin/reports?month=${notice.ref}`;
  if (notice.kind === "payment_received" || notice.kind === "payment_reminder") return "/student/payments";
  return "/notifications";
}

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
