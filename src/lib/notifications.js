import "server-only";
import { getDb } from "@/lib/db";
import { currentMonth, shiftMonth } from "@/lib/dates";

// In-app notifications. notify() is the single place that creates them,
// so web push (PWA phase) can be added here later.
export function notify(userId, kind, ref) {
  getDb().prepare("INSERT OR IGNORE INTO notifications (user_id, kind, ref) VALUES (?, ?, ?)").run(userId, kind, ref);
}

// Once a month is over, its report notice is created for the super admin.
// Runs on page loads (no cron needed); UNIQUE makes repeated calls harmless.
export function ensureMonthlyReportNotice(userId) {
  notify(userId, "monthly_report", shiftMonth(currentMonth(), -1));
}

export function unreadCount(userId) {
  return getDb().prepare("SELECT COUNT(*) FROM notifications WHERE user_id = ? AND read_at IS NULL").pluck().get(userId);
}

export function listNotifications(userId, limit = 50) {
  return getDb()
    .prepare("SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC, id DESC LIMIT ?")
    .all(userId, limit);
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
