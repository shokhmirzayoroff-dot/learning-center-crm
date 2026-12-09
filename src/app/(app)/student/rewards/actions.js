"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { requestReward } from "@/lib/points";
import { toId } from "@/lib/format";

// The student asks for a reward; the points are kept aside until staff decide.
export async function requestRewardAction(formData) {
  const user = await requireUser(["student"]);
  const t = await getT();
  const errorKey = requestReward(user.id, toId(formData.get("reward_id")), user.full_name);
  if (errorKey) return { error: t(errorKey) };
  revalidatePath("/student/rewards");
  // The button may disappear (not enough points left), so the message is shown by the page.
  redirect("/student/rewards?sent=1#requests");
}
