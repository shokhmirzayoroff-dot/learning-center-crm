import "server-only";
import { getDb } from "@/lib/db";
import { paymentSheet } from "@/lib/payments";
import { shiftMonth } from "@/lib/dates";
import { refundsForMonth } from "@/lib/refunds";

// Everything the super admin's monthly report shows for one 'YYYY-MM'.
export function monthlyReport(month) {
  const db = getDb();

  // Joined / left / graduated, from the membership history.
  const events = db
    .prepare(
      `SELECT e.event, e.event_date, u.id AS student_id, u.full_name, u.photo_path, g.name AS group_name
       FROM enrollment_events e
       JOIN users u ON u.id = e.student_id
       JOIN groups g ON g.id = e.group_id
       WHERE e.event_date >= ? AND e.event_date < ?
       ORDER BY e.event_date, u.full_name`,
    )
    .all(`${month}-01`, `${shiftMonth(month, 1)}-01`);
  const movement = Object.fromEntries(
    ["joined", "left", "graduated"].map((kind) => {
      const list = events.filter((e) => e.event === kind);
      return [kind, { list, students: new Set(list.map((e) => e.student_id)).size }];
    }),
  );

  // Income: paid and partly paid records of this month, by payment method.
  const paid = db
    .prepare(
      `SELECT p.amount, p.status, p.method, p.paid_at, p.note, u.full_name, g.name AS group_name
       FROM payments p
       JOIN users u ON u.id = p.student_id
       JOIN groups g ON g.id = p.group_id
       WHERE p.month = ? AND p.status IN ('paid', 'partial')
       ORDER BY p.paid_at, u.full_name`,
    )
    .all(month);
  const byMethod = {};
  for (const p of paid) {
    const key = p.method ?? "none";
    byMethod[key] = (byMethod[key] ?? 0) + p.amount;
  }
  const refunds = refundsForMonth(month);
  const refunded = refunds.reduce((sum, r) => sum + r.amount, 0);
  // Income after refunds.
  const collected = paid.reduce((sum, p) => sum + p.amount, 0) - refunded;

  // Debts: one line per student, with all their overdue groups (unpaid part only).
  const debtsByStudent = new Map();
  for (const r of paymentSheet({ month, status: "debt" })) {
    const d = debtsByStudent.get(r.student_id) ?? {
      student_id: r.student_id, full_name: r.full_name, photo_path: r.photo_path, phone: r.phone, groups: [], amount: 0,
    };
    d.groups.push(r.group_name);
    d.amount += r.owed;
    debtsByStudent.set(r.student_id, d);
  }
  const debtors = [...debtsByStudent.values()].sort((a, b) => b.amount - a.amount);
  const totalDebt = debtors.reduce((sum, d) => sum + d.amount, 0);

  return { movement, paid, byMethod, collected, refunds, refunded, debtors, totalDebt };
}
