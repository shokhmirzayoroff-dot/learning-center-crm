"use server";

import { requireUser } from "@/lib/auth";
import { getLocale, getT } from "@/i18n";
import { BRAND } from "@/config/brand";
import { NOTIFIED_ROLES } from "@/lib/notifications";
import { pushToUser, removePushSubscription, savePushSubscription } from "@/lib/push";

// This device allowed notifications: remember it for the signed-in user.
// Also called on every visit, so a shared device follows whoever signed in last.
export async function savePushAction(subscription) {
  const user = await requireUser(NOTIFIED_ROLES);
  return { ok: savePushSubscription(user.id, subscription, await getLocale()) };
}

export async function removePushAction(endpoint) {
  const user = await requireUser(NOTIFIED_ROLES);
  removePushSubscription(user.id, endpoint);
  return { ok: true };
}

// "Send a test" button: one message to all of the user's devices.
export async function testPushAction() {
  const user = await requireUser(NOTIFIED_ROLES);
  const t = await getT();
  const delivered = await pushToUser(user.id, { title: BRAND.fullName, body: t("push.testBody"), url: "/notifications", tag: "test" });
  return delivered ? { message: t("push.testSent") } : { error: t("push.testFailed") };
}
