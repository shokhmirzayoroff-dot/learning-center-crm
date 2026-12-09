"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { STAFF_ROLES } from "@/lib/permissions";
import { paymentTarget, recordPayment } from "@/lib/payment-record";
import { readPaymentForm } from "@/lib/validation";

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
