"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { getDb } from "@/lib/db";
import { STAFF_ROLES } from "@/lib/permissions";
import { decideRewardRequest, getReward } from "@/lib/points";
import { readRewardForm } from "@/lib/validation";
import { toId } from "@/lib/format";

export async function createRewardAction(formData) {
  await requireUser(STAFF_ROLES);
  const t = await getT();
  const { values, errorKey } = readRewardForm(formData);
  if (errorKey) return { error: t(errorKey) };
  getDb()
    .prepare("INSERT INTO rewards (name, description, cost, stock, is_active) VALUES (?, ?, ?, ?, 1)")
    .run(values.name, values.description, values.cost, values.stock);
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
  revalidatePath("/admin/rewards");
  return { message: t("common.saved") };
}

export async function giveRewardAction(formData) {
  const user = await requireUser(STAFF_ROLES);
  const t = await getT();
  if (!decideRewardRequest(toId(formData.get("id")), "given", user.id)) return { error: t("claims.errors.decided") };
  revalidatePath("/admin", "layout");
  return { message: t("rewards.givenDone") };
}

export async function rejectRewardAction(formData) {
  const user = await requireUser(STAFF_ROLES);
  const t = await getT();
  const reason = String(formData.get("reason") ?? "").trim();
  if (!reason || reason.length > 200) return { error: t("claims.errors.reason") };
  if (!decideRewardRequest(toId(formData.get("id")), "rejected", user.id, reason)) return { error: t("claims.errors.decided") };
  revalidatePath("/admin", "layout");
  return { message: t("rewards.rejectedDone") };
}
