import "server-only";
import { getDb } from "@/lib/db";

// Refunds: money given back for a paid month. The payment record is kept;
// income in reports and on the dashboard is counted after refunds.

export function getPaymentWithRefunds(paymentId) {
  const db = getDb();
  const payment = db
    .prepare(
      `SELECT p.*, u.full_name, u.phone, g.name AS group_name,
              (SELECT COALESCE(SUM(amount), 0) FROM refunds r WHERE r.payment_id = p.id) AS refunded
       FROM payments p JOIN users u ON u.id = p.student_id JOIN groups g ON g.id = p.group_id
       WHERE p.id = ?`,
    )
    .get(paymentId);
  if (!payment) return null;
  const refunds = db
    .prepare(
      `SELECT r.*, u.full_name AS created_by_name FROM refunds r LEFT JOIN users u ON u.id = r.created_by
       WHERE r.payment_id = ? ORDER BY r.refunded_on, r.id`,
    )
    .all(paymentId);
  return { ...payment, refunds };
}

// Returns an i18n error key or null. Only money that was received can go back.
export function addRefund(payment, { amount, reason, date }, userId) {
  if (payment.status !== "paid" && payment.status !== "partial") return "refunds.errors.notPaid";
  if (amount > payment.amount - payment.refunded) return "refunds.errors.tooMuch";
  getDb()
    .prepare("INSERT INTO refunds (payment_id, amount, reason, refunded_on, created_by) VALUES (?, ?, ?, ?, ?)")
    .run(payment.id, amount, reason, date, userId);
  return null;
}

// Refunds of the fees of one month, newest first (for the monthly report).
export function refundsForMonth(month) {
  return getDb()
    .prepare(
      `SELECT r.amount, r.reason, r.refunded_on, u.full_name, g.name AS group_name
       FROM refunds r JOIN payments p ON p.id = r.payment_id
       JOIN users u ON u.id = p.student_id JOIN groups g ON g.id = p.group_id
       WHERE p.month = ? ORDER BY r.refunded_on DESC, r.id DESC`,
    )
    .all(month);
}
