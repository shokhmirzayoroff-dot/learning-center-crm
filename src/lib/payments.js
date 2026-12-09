import "server-only";
import { getDb } from "@/lib/db";
import { pickMonth, shiftMonth } from "@/lib/dates";
import { toId } from "@/lib/format";
import { PAYMENT_METHODS } from "@/lib/validation";
import { isBeforeDue } from "@/lib/due";

export { PAYMENT_DUE_DAY, dueDate, isBeforeDue } from "@/lib/due";

// One row per student per group for a month.
// A student without a payment record that month is "pending" until the due date
// and "debt" after it; the amount defaults to the group's monthly fee.
// Students who joined the group after that month are left out.
// Parameters: (beforeDue 0|1, month, month).
const SHEET_SQL = `
  SELECT u.id AS student_id, u.full_name, u.photo_path, u.phone,
         g.id AS group_id, g.name AS group_name, g.monthly_fee,
         p.id AS payment_id, p.paid_at, p.note, p.method,
         COALESCE(p.amount, g.monthly_fee) AS amount,
         COALESCE(p.status, CASE WHEN ? THEN 'pending' ELSE 'debt' END) AS status
  FROM group_students gs
  JOIN users u ON u.id = gs.student_id
  JOIN groups g ON g.id = gs.group_id
  LEFT JOIN payments p
    ON p.student_id = gs.student_id AND p.group_id = gs.group_id AND p.month = ?
  WHERE (u.is_active = 1 OR p.id IS NOT NULL)
    AND (substr(gs.joined_at, 1, 7) <= ? OR p.id IS NOT NULL)`;

const sheetArgs = (month) => [isBeforeDue(month) ? 1 : 0, month, month];

export function paymentSheet({ month, groupId, status, method }) {
  const where = [];
  const args = sheetArgs(month);
  if (groupId) {
    where.push("group_id = ?");
    args.push(groupId);
  }
  if (status) {
    where.push("status = ?");
    args.push(status);
  }
  if (method) {
    where.push("method = ?");
    args.push(method);
  }
  const filter = where.length ? ` WHERE ${where.join(" AND ")}` : "";
  return getDb()
    .prepare(`SELECT * FROM (${SHEET_SQL})${filter} ORDER BY group_name, full_name`)
    .all(...args);
}

// The payments page filters from the URL (?month, group, status, method, q),
// checked, plus the matching rows. Shared by the page and its Excel download.
export function filteredSheet(params, groups) {
  const month = pickMonth(params.month);
  const groupId = groups.some((g) => g.id === toId(params.group)) ? toId(params.group) : null;
  const status = ["paid", "pending", "debt"].includes(params.status) ? params.status : "";
  const method = PAYMENT_METHODS.includes(params.method) ? params.method : "";
  const q = String(params.q ?? "").trim();
  const needle = q.toLowerCase();
  const rows = paymentSheet({ month, groupId, status, method }).filter(
    (r) => !needle || r.full_name.toLowerCase().includes(needle) || (r.phone ?? "").includes(needle),
  );
  return { month, groupId, status, method, q, rows };
}

export function getPayment({ student_id, group_id, month }) {
  return getDb()
    .prepare("SELECT * FROM payments WHERE student_id = ? AND group_id = ? AND month = ?")
    .get(student_id, group_id, month);
}

// Insert or update: one record per student + group + month (UNIQUE in the schema).
export function savePayment({ student_id, group_id, month, amount, status, paid_at, method, note }) {
  getDb()
    .prepare(
      `INSERT INTO payments (student_id, group_id, month, amount, status, paid_at, method, note)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (student_id, group_id, month)
       DO UPDATE SET amount = excluded.amount, status = excluded.status, paid_at = excluded.paid_at,
                     method = excluded.method, note = excluded.note`,
    )
    .run(student_id, group_id, month, amount, status, paid_at, method, note);
}

// Totals for the dashboard and the payments page.
export function monthSummary(month) {
  const db = getDb();
  const totals = db
    .prepare(
      `SELECT COUNT(*) AS rows,
              COALESCE(SUM(CASE WHEN status = 'paid' THEN amount END), 0) AS collected,
              COALESCE(SUM(CASE WHEN status = 'debt' THEN amount END), 0) AS debt_amount,
              COUNT(CASE WHEN status = 'debt' THEN 1 END) AS debt_count,
              COALESCE(SUM(CASE WHEN status = 'pending' THEN amount END), 0) AS pending_amount,
              COUNT(CASE WHEN status = 'pending' THEN 1 END) AS pending_count,
              COUNT(CASE WHEN status = 'paid' THEN 1 END) AS paid_count
       FROM (${SHEET_SQL})`,
    )
    .get(...sheetArgs(month));
  const students = db.prepare("SELECT COUNT(*) FROM users WHERE role = 'student' AND is_active = 1").pluck().get();
  // A group is active when it has at least one active student.
  const activeGroups = db
    .prepare(
      `SELECT COUNT(DISTINCT gs.group_id) FROM group_students gs
       JOIN users u ON u.id = gs.student_id WHERE u.is_active = 1`,
    )
    .pluck()
    .get();
  return { ...totals, students, activeGroups };
}

// Biggest unpaid amounts first.
export function topDebtors(month, limit = 8) {
  return getDb()
    .prepare(`SELECT * FROM (${SHEET_SQL}) WHERE status = 'debt' ORDER BY amount DESC, full_name LIMIT ?`)
    .all(...sheetArgs(month), limit);
}

// Latest paid records (any month), newest payment date first, for the dashboard feed.
export function recentPayments(limit = 6) {
  return getDb()
    .prepare(
      `SELECT p.amount, p.month, p.method, p.paid_at, u.id AS student_id, u.full_name, u.photo_path, g.name AS group_name
       FROM payments p
       JOIN users u ON u.id = p.student_id
       JOIN groups g ON g.id = p.group_id
       WHERE p.status = 'paid' AND p.paid_at IS NOT NULL
       ORDER BY p.paid_at DESC, p.id DESC LIMIT ?`,
    )
    .all(limit);
}

// Money collected per month for the last `count` months up to `month` (oldest first),
// by the month the fee is for. Months without payments are 0.
export function incomeByMonth(month, count = 6) {
  const first = shiftMonth(month, -(count - 1));
  const rows = getDb()
    .prepare(
      `SELECT month, SUM(amount) AS collected FROM payments
       WHERE status = 'paid' AND month BETWEEN ? AND ? GROUP BY month`,
    )
    .all(first, month);
  const byMonth = new Map(rows.map((r) => [r.month, r.collected]));
  return Array.from({ length: count }, (_, i) => {
    const m = shiftMonth(first, i);
    return { month: m, collected: byMonth.get(m) ?? 0 };
  });
}
