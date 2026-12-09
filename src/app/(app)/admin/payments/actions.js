"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { STAFF_ROLES } from "@/lib/permissions";
import { paymentTarget, recordPayment } from "@/lib/payment-record";
import { readPaymentForm } from "@/lib/validation";
import { addRefund, getPaymentWithRefunds } from "@/lib/refunds";
import { today } from "@/lib/dates";
import { toId } from "@/lib/format";

// Marks one student's month in one group as paid, partly paid or debt
// (insert or update, never a duplicate). For "partial" the amount is what was
// paid so far; when it reaches the group fee the month counts as paid.
export async function savePaymentAction(formData) {
  await requireUser(STAFF_ROLES);
  const t = await getT();
  const { values, errorKey } = readPaymentForm(formData);
  if (errorKey) return { error: t(errorKey) };

  const student = paymentTarget(values.student_id, values.group_id);
  if (!student) return { error: t("payments.errors.notInGroup") };
  recordPayment(values, student);
  revalidatePath("/admin/payments");
  return { message: t("payments.saved", { name: student.full_name, status: t(`payments.${values.status}`) }) };
}

// Money given back for a paid month (e.g. the student left). The payment stays;
// income counts the refund off.
export async function refundAction(formData) {
  const user = await requireUser(STAFF_ROLES);
  const t = await getT();
  const payment = getPaymentWithRefunds(toId(formData.get("payment_id")));
  if (!payment) return { error: t("common.notFound") };
  const amount = Number(String(formData.get("amount") ?? "").trim());
  const reason = String(formData.get("reason") ?? "").trim();
  if (!Number.isInteger(amount) || amount <= 0) return { error: t("payments.errors.amount") };
  if (!reason || reason.length > 200) return { error: t("refunds.errors.reason") };
  const errorKey = addRefund(payment, { amount, reason, date: today() }, user.id);
  if (errorKey) return { error: t(errorKey) };
  revalidatePath("/admin", "layout");
  return { message: t("refunds.saved", { name: payment.full_name }) };
}
