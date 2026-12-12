"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { getDb } from "@/lib/db";
import { STAFF_ROLES } from "@/lib/permissions";
import { decideRewardRequest, getReward } from "@/lib/points";
import { readRewardForm } from "@/lib/validation";
import { toId } from "@/lib/format";
import { audit } from "@/lib/audit";

export async function createRewardAction(formData) {
  await requireUser(STAFF_ROLES);
  const t = await getT();
  const { values, errorKey } = readRewardForm(formData);
  if (errorKey) return { error: t(errorKey) };
  getDb()
    .prepare("INSERT INTO rewards (name, description, cost, stock, is_active) VALUES (?, ?, ?, ?, 1)")
    .run(values.name, values.description, values.cost, values.stock);
  await audit("reward_create", { type: "reward", name: values.name }, { cost: values.cost });
  revalidatePath("/admin/rewards");
  return { message: t("rewards.created", { name: values.name }) };
}

export async function updateRewardAction(formData) {
  await requireUser(STAFF_ROLES);
  const t = await getT();
  const reward = getReward(toId(formData.get("id")));
  if (!reward) return { error: t("common.notFound") };
  const { values, errorKey } = readRewardForm(formData);
  if (errorKey) return { error: t(errorKey) };
  getDb()
    .prepare("UPDATE rewards SET name = ?, description = ?, cost = ?, stock = ?, is_active = ? WHERE id = ?")
    .run(values.name, values.description, values.cost, values.stock, values.is_active, reward.id);
  await audit("reward_update", { type: "reward", id: reward.id, name: values.name }, { cost: values.cost, active: !!values.is_active });
  revalidatePath("/admin/rewards");
  return { message: t("common.saved") };
}

export async function giveRewardAction(formData) {
  const user = await requireUser(STAFF_ROLES);
  const t = await getT();
  if (!decideRewardRequest(toId(formData.get("id")), "given", user.id)) return { error: t("claims.errors.decided") };
  await audit("reward_give", { type: "reward_request", id: toId(formData.get("id")) });
  revalidatePath("/admin", "layout");
  // The request leaves the list (and its form with it), so the page shows the result.
  redirect("/admin/rewards?done=given");
}

export async function rejectRewardAction(formData) {
  const user = await requireUser(STAFF_ROLES);
  const t = await getT();
  const reason = String(formData.get("reason") ?? "").trim();
  if (!reason || reason.length > 200) return { error: t("claims.errors.reason") };
  if (!decideRewardRequest(toId(formData.get("id")), "rejected", user.id, reason)) return { error: t("claims.errors.decided") };
  await audit("reward_reject", { type: "reward_request", id: toId(formData.get("id")) }, { reason });
  revalidatePath("/admin", "layout");
  redirect("/admin/rewards?done=rejected");
}
