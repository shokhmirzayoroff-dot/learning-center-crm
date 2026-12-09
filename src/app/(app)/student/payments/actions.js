"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { claimMonths, createClaim, hasPendingClaim, monthsOwed, readReceipt } from "@/lib/claims";
import { paymentTarget } from "@/lib/payment-record";
import { formatMoney } from "@/lib/format";
import { currentMonth, shiftMonth } from "@/lib/dates";
import { toId } from "@/lib/format";
import { isParentOf } from "@/lib/parents";
import { MAX_CLAIM_MONTHS, readClaimForm } from "@/lib/validation";

// "I paid online": the student (or a parent, for their child) reports a payment;
// staff get a notice to check it.
export async function sendClaimAction(formData) {
  const viewer = await requireUser(["student", "parent"]);
  const t = await getT();
  const user = viewer.role === "student" ? viewer : { id: toId(formData.get("student_id")) };
  if (viewer.role === "parent" && !isParentOf(viewer.id, user.id)) return { error: t("parents.errors.child") };
  const { values, errorKey } = readClaimForm(formData);
  if (errorKey) return { error: t(errorKey) };
  const target = paymentTarget(user.id, values.group_id);
  if (!target) return { error: t("claims.errors.group") };
  // Paying ahead is fine, but not further than MAX_CLAIM_MONTHS from now.
  const months = claimMonths(values);
  if (months.at(-1) > shiftMonth(currentMonth(), MAX_CLAIM_MONTHS)) return { error: t("claims.errors.future", { max: MAX_CLAIM_MONTHS }) };
  if (hasPendingClaim(user.id, values.group_id, months)) return { error: t("claims.errors.pending") };
  // Not more than is still owed for those months (a paid month can't be paid again).
  const owed = monthsOwed(user.id, values.group_id, months, target.monthly_fee).reduce((sum, m) => sum + m.owed, 0);
  if (owed === 0) return { error: t("claims.errors.paid") };
  if (values.amount > owed) return { error: t("claims.errors.tooMuch", { max: formatMoney(owed) }) };
  const receipt = await readReceipt(formData.get("receipt"));
  if (receipt.errorKey) return { error: t(receipt.errorKey) };

  createClaim({ studentId: user.id, groupId: values.group_id, ...values, receipt }, target);
  revalidatePath("/student/payments");
  return { message: t("claims.sent") };
}
