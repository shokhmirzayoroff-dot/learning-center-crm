"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { NOTIFIED_ROLES, getNotification, markRead, noticeLink } from "@/lib/notifications";
import { toId } from "@/lib/format";

// Mark one notice as read and open what it points to.
export async function openNotification(formData) {
  const user = await requireUser(NOTIFIED_ROLES);
  const notice = getNotification(toId(formData.get("id")), user.id);
  if (!notice) return;
  markRead(user.id, notice.id);
  revalidatePath("/", "layout"); // refresh the bell count
  redirect(noticeLink(notice));
}

export async function markAllRead() {
  const user = await requireUser(NOTIFIED_ROLES);
  markRead(user.id);
  revalidatePath("/", "layout");
}
