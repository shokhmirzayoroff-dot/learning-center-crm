"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { STAFF_ROLES } from "@/lib/permissions";
import { claimMonthLabel, claimMonths, confirmClaim, getClaim, monthsOwed, rejectClaim } from "@/lib/claims";
import { toId } from "@/lib/format";
import { audit } from "@/lib/audit";

async function loadPending(formData) {
  const user = await requireUser(STAFF_ROLES);
  const t = await getT();
  const claim = getClaim(toId(formData.get("id")));
  if (!claim) return { t, error: t("common.notFound") };
  if (claim.status !== "pending") return { t, error: t("claims.errors.decided") };
  return { user, t, claim };
}

export async function confirmClaimAction(formData) {
  const { user, t, claim, error } = await loadPending(formData);
  if (error) return { error };
  // Paid in the meantime (e.g. cash at the desk): confirming would count it twice.
  const owed = monthsOwed(claim.student_id, claim.group_id, claimMonths(claim), claim.monthly_fee).reduce((sum, m) => sum + m.owed, 0);
  if (claim.amount > owed) return { error: t("claims.errors.paidAlready") };
  const status = confirmClaim(claim, user.id);
  await audit("claim_confirm", { type: "user", id: claim.student_id }, { group: claim.group_name, month: claimMonthLabel(claim), amount: claim.amount });
  revalidatePath("/admin", "layout");
  // The confirmed claim leaves the list (and its form with it), so the page shows the result.
  redirect(`/admin/payments/claims?done=confirmed&id=${claim.id}&st=${status}`);
}

export async function rejectClaimAction(formData) {
  const { user, t, claim, error } = await loadPending(formData);
  if (error) return { error };
  const reason = String(formData.get("reason") ?? "").trim();
  if (!reason) return { error: t("claims.errors.reason") };
  if (reason.length > 200) return { error: t("payments.errors.note") };
  rejectClaim(claim, user.id, reason);
  await audit("claim_reject", { type: "user", id: claim.student_id }, { group: claim.group_name, month: claimMonthLabel(claim), amount: claim.amount, reason });
  revalidatePath("/admin", "layout");
  redirect(`/admin/payments/claims?done=rejected&id=${claim.id}`);
}
