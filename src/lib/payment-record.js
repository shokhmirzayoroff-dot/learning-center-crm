import "server-only";
import { getDb } from "@/lib/db";
import { getPayment, savePayment } from "@/lib/payments";
import { notify } from "@/lib/notifications";
import { clearPaymentReminder, setReminderAmount } from "@/lib/reminders";

// The student's membership in the group with their fee (after discount), or undefined.
export function paymentTarget(studentId, groupId) {
  return getDb()
    .prepare(
      `SELECT u.full_name, g.name AS group_name, MAX(g.monthly_fee - gs.discount, 0) AS monthly_fee FROM group_students gs
       JOIN users u ON u.id = gs.student_id JOIN groups g ON g.id = gs.group_id
       WHERE gs.group_id = ? AND gs.student_id = ?`,
    )
    .get(groupId, studentId);
}

// Saves one month's payment (values from readPaymentForm or a confirmed online
// payment) and tells the student. A partial amount that reaches the fee is saved
// as paid. `target` comes from paymentTarget(). Returns the saved values.
export function recordPayment(values, target) {
  if (values.status === "partial" && values.amount >= target.monthly_fee) values.status = "paid";

  const before = getPayment(values);
  savePayment(values);
  const ref = `${values.group_id}:${values.month}`;
  const data = { month: values.month, group: target.group_name, amount: values.amount, method: values.method };
  // Tell the student when the month becomes paid (not on every re-save of a paid record).
  if (values.status === "paid") clearPaymentReminder(values.student_id, values.group_id, values.month);
  if (values.status === "paid" && before?.status !== "paid") {
    notify(values.student_id, "payment_received", ref, { refresh: true, data });
  }
  // A new or changed part payment: tell the student what was received and what is left.
  if (values.status === "partial" && (before?.status !== "partial" || before.amount !== values.amount)) {
    const remaining = target.monthly_fee - values.amount;
    setReminderAmount(values.student_id, values.group_id, values.month, remaining);
    notify(values.student_id, "payment_partial", ref, { refresh: true, data: { ...data, remaining } });
  }
  return values;
}
