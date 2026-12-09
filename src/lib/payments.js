import "server-only";
import { getDb } from "@/lib/db";
import { pickMonth, shiftMonth } from "@/lib/dates";
import { toId } from "@/lib/format";
import { PAYMENT_METHODS } from "@/lib/validation";
import { isBeforeDue } from "@/lib/due";

export { PAYMENT_DUE_DAY, dueDate, isBeforeDue } from "@/lib/due";

// One row per student per group for a month.
// A student without a payment record that month is "pending" until the due date
// and "debt" after it; the amount defaults to the student's fee (group fee minus
// the student's discount, column monthly_fee; base_fee is the group's own fee).
// A "partial" record: amount = paid so far, the rest of the fee is still owed
// (pending until the due date, debt after it).
// Extra columns: paid_amount (money received), refunded (given back),
// owed (still to pay),
// is_debt (1 when the owed part is overdue or marked as debt).
// Students who joined the group after that month are left out, and so are months
// before the group's start date or after its end date (unless a record exists).
// A 100% discount counts as paid.
// Parameters: (beforeDue 0|1, month).
const SHEET_SQL = `
  SELECT s.*,
         CASE WHEN s.status IN ('paid', 'partial') THEN s.amount ELSE 0 END AS paid_amount,
         CASE s.status WHEN 'paid' THEN 0
                       WHEN 'partial' THEN MAX(s.monthly_fee - s.amount, 0)
                       ELSE s.amount END AS owed,
         (s.status = 'debt' OR (s.status = 'partial' AND NOT s.before_due)) AS is_debt
  FROM (
    SELECT u.id AS student_id, u.full_name, u.photo_path, u.phone,
           g.id AS group_id, g.name AS group_name, g.monthly_fee AS base_fee, gs.discount,
           MAX(g.monthly_fee - gs.discount, 0) AS monthly_fee,
           p.id AS payment_id, p.paid_at, p.note, p.method, prm.before_due,
           (SELECT COALESCE(SUM(r.amount), 0) FROM refunds r WHERE r.payment_id = p.id) AS refunded,
           COALESCE(p.amount, MAX(g.monthly_fee - gs.discount, 0)) AS amount,
           COALESCE(p.status, CASE WHEN MAX(g.monthly_fee - gs.discount, 0) = 0 THEN 'paid'
                                   WHEN prm.before_due THEN 'pending' ELSE 'debt' END) AS status
    FROM (SELECT ? AS before_due, ? AS month) prm
    CROSS JOIN group_students gs
    JOIN users u ON u.id = gs.student_id
    JOIN groups g ON g.id = gs.group_id
    LEFT JOIN payments p
      ON p.student_id = gs.student_id AND p.group_id = gs.group_id AND p.month = prm.month
    WHERE (u.is_active = 1 OR p.id IS NOT NULL)
      AND (p.id IS NOT NULL OR (substr(gs.joined_at, 1, 7) <= prm.month
           AND (g.start_date IS NULL OR substr(g.start_date, 1, 7) <= prm.month)
           AND (g.end_date IS NULL OR substr(g.end_date, 1, 7) >= prm.month)))
  ) s`;

export const SHEET_STATUSES = ["paid", "partial", "pending", "debt"];

const sheetArgs = (month) => [isBeforeDue(month) ? 1 : 0, month];

// status "debt" means everything overdue: debts and late partial payments.
export function paymentSheet({ month, groupId, status, method }) {
  const where = [];
  const args = sheetArgs(month);
  if (groupId) {
    where.push("group_id = ?");
    args.push(groupId);
  }
  if (status === "debt") {
    where.push("is_debt AND owed > 0");
  } else if (status) {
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
  const status = SHEET_STATUSES.includes(params.status) ? params.status : "";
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
              COALESCE(SUM(paid_amount - refunded), 0) AS collected,
              COALESCE(SUM(CASE WHEN is_debt THEN owed END), 0) AS debt_amount,
              COUNT(CASE WHEN is_debt AND owed > 0 THEN 1 END) AS debt_count,
              COALESCE(SUM(CASE WHEN NOT is_debt THEN owed END), 0) AS pending_amount,
              COUNT(CASE WHEN NOT is_debt AND owed > 0 THEN 1 END) AS pending_count,
              COUNT(CASE WHEN status = 'partial' THEN 1 END) AS partial_count,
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

// Biggest overdue amounts first (debts and late partial payments).
export function topDebtors(month, limit = 8) {
  return getDb()
    .prepare(`SELECT * FROM (${SHEET_SQL}) WHERE is_debt AND owed > 0 ORDER BY owed DESC, full_name LIMIT ?`)
    .all(...sheetArgs(month), limit);
}

// Latest paid or partly paid records (any month), newest payment date first, for the dashboard feed.
export function recentPayments(limit = 6) {
  return getDb()
    .prepare(
      `SELECT p.amount, p.month, p.method, p.paid_at, p.status, u.id AS student_id, u.full_name, u.photo_path, g.name AS group_name
       FROM payments p
       JOIN users u ON u.id = p.student_id
       JOIN groups g ON g.id = p.group_id
       WHERE p.status IN ('paid', 'partial') AND p.paid_at IS NOT NULL
       ORDER BY p.paid_at DESC, p.id DESC LIMIT ?`,
    )
    .all(limit);
}

// Money collected per month for the last `count` months up to `month` (oldest first),
// by the month the fee is for, after refunds. Months without payments are 0.
export function incomeByMonth(month, count = 6) {
  const first = shiftMonth(month, -(count - 1));
  const rows = getDb()
    .prepare(
      `SELECT month, SUM(amount) - COALESCE(SUM((SELECT SUM(r.amount) FROM refunds r WHERE r.payment_id = payments.id)), 0) AS collected
       FROM payments WHERE status IN ('paid', 'partial') AND month BETWEEN ? AND ? GROUP BY month`,
    )
    .all(first, month);
  const byMonth = new Map(rows.map((r) => [r.month, r.collected]));
  return Array.from({ length: count }, (_, i) => {
    const m = shiftMonth(first, i);
    return { month: m, collected: byMonth.get(m) ?? 0 };
  });
}
