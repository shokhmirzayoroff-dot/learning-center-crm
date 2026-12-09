"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { createClaim, hasPendingClaim, readReceipt } from "@/lib/claims";
import { paymentTarget } from "@/lib/payment-record";
import { getPayment } from "@/lib/payments";
import { formatMoney } from "@/lib/format";
import { currentMonth, shiftMonth } from "@/lib/dates";
import { readClaimForm } from "@/lib/validation";

// "I paid online": the student reports a payment; staff get a notice to check it.
export async function sendClaimAction(formData) {
  const user = await requireUser(["student"]);
  const t = await getT();
  const { values, errorKey } = readClaimForm(formData);
  if (errorKey) return { error: t(errorKey) };
  const target = paymentTarget(user.id, values.group_id);
  if (!target) return { error: t("claims.errors.group") };
  if (values.month > shiftMonth(currentMonth(), 1)) return { error: t("claims.errors.future") };
  if (hasPendingClaim(user.id, values.group_id, values.month)) return { error: t("claims.errors.pending") };
  // Not more than is still owed for that month (a paid month can't be paid again).
  const before = getPayment({ student_id: user.id, group_id: values.group_id, month: values.month });
  if (before?.status === "paid") return { error: t("claims.errors.paid") };
  const owed = target.monthly_fee - (before?.status === "partial" ? before.amount : 0);
  if (values.amount > owed) return { error: t("claims.errors.tooMuch", { max: formatMoney(owed) }) };
  const receipt = await readReceipt(formData.get("receipt"));
  if (receipt.errorKey) return { error: t(receipt.errorKey) };

  createClaim({ studentId: user.id, groupId: values.group_id, ...values, receipt }, target);
  revalidatePath("/student/payments");
  return { message: t("claims.sent") };
}
