"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { STAFF_ROLES } from "@/lib/permissions";
import { paymentTarget, recordPayment } from "@/lib/payment-record";
import { getPayment } from "@/lib/payments";
import { readPaymentForm } from "@/lib/validation";
import { addRefund, getPaymentWithRefunds } from "@/lib/refunds";
import { today } from "@/lib/dates";
import { formatMoney, toId } from "@/lib/format";
import { audit } from "@/lib/audit";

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
  // Money already refunded from this month: the record can't drop below it.
  const before = getPayment(values);
  const refunded = before ? getPaymentWithRefunds(before.id).refunded : 0;
  if (refunded > 0 && (values.status === "debt" || values.amount < refunded)) {
    return { error: t("refunds.errors.locked", { refunded: formatMoney(refunded) }) };
  }
  recordPayment(values, student);
  await audit("payment_save", { type: "user", id: values.student_id }, { group: student.group_name, month: values.month, status: values.status, amount: values.amount });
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
  await audit("refund_add", { type: "user", id: payment.student_id }, { group: payment.group_name, month: payment.month, amount, reason });
  revalidatePath("/admin", "layout");
  return { message: t("refunds.saved", { name: payment.full_name }) };
}
