"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { STAFF_ROLES } from "@/lib/permissions";
import { getGroup } from "@/lib/groups";
import { sendAnnouncement } from "@/lib/announcements";
import { readAnnouncementForm } from "@/lib/validation";
import { audit } from "@/lib/audit";
import { cut } from "@/lib/format";

export async function sendAnnouncementAction(formData) {
  const user = await requireUser(STAFF_ROLES);
  const t = await getT();
  const { values, errorKey } = readAnnouncementForm(formData);
  if (errorKey) return { error: t(errorKey) };
  const group = values.group_id ? getGroup(values.group_id) : null;
  if (values.group_id && !group) return { error: t("common.notFound") };

  const count = sendAnnouncement({ authorId: user.id, group, text: values.text });
  await audit("announcement_send", group ? { type: "group", id: group.id } : {}, { text: cut(values.text, 120), count });
  revalidatePath("/admin/announcements");
  return { message: t("announcements.sent", { count }) };
}
