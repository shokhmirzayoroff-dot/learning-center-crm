"use server";

import { revalidatePath } from "next/cache";
import { getDb } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { STAFF_ROLES } from "@/lib/permissions";
import { getPayment, savePayment } from "@/lib/payments";
import { notify } from "@/lib/notifications";
import { clearPaymentReminder } from "@/lib/reminders";
import { readPaymentForm } from "@/lib/validation";

// Marks one student's month in one group as paid or debt (insert or update, never a duplicate).
export async function savePaymentAction(formData) {
  await requireUser(STAFF_ROLES);
  const t = await getT();
  const { values, errorKey } = readPaymentForm(formData);
  if (errorKey) return { error: t(errorKey) };

  const student = getDb()
    .prepare(
      `SELECT u.full_name, g.name AS group_name FROM group_students gs
       JOIN users u ON u.id = gs.student_id JOIN groups g ON g.id = gs.group_id
       WHERE gs.group_id = ? AND gs.student_id = ?`,
    )
    .get(values.group_id, values.student_id);
  if (!student) return { error: t("payments.errors.notInGroup") };

  const before = getPayment(values);
  savePayment(values);
  // Tell the student when the month becomes paid (not on every re-save of a paid record).
  if (values.status === "paid") clearPaymentReminder(values.student_id, values.group_id, values.month);
  if (values.status === "paid" && before?.status !== "paid") {
    notify(values.student_id, "payment_received", `${values.group_id}:${values.month}`, {
      refresh: true,
      data: { month: values.month, group: student.group_name, amount: values.amount, method: values.method },
    });
  }
  revalidatePath("/admin/payments");
  return { message: t("payments.saved", { name: student.full_name, status: t(`payments.${values.status}`) }) };
}
