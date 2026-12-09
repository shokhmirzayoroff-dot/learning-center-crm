"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { STAFF_ROLES } from "@/lib/permissions";
import { getGroup, isGroupFull } from "@/lib/groups";
import { convertLead, createLead, getLead, updateLead } from "@/lib/leads";
import { readConvertForm, readLeadForm } from "@/lib/validation";
import { toId } from "@/lib/format";
import { audit } from "@/lib/audit";

const validGroup = (id) => (id && getGroup(id) ? id : null);

export async function createLeadAction(formData) {
  const user = await requireUser(STAFF_ROLES);
  const t = await getT();
  const { values, errorKey } = readLeadForm(formData);
  if (errorKey) return { error: t(errorKey) };
  if (values.status === "won") values.status = "new"; // "won" only by converting
  values.group_id = validGroup(values.group_id);
  const id = createLead(values, user.id);
  await audit("lead_create", { type: "lead", id, name: values.full_name });
  revalidatePath("/admin/leads");
  redirect(`/admin/leads/${id}?created=1`);
}

export async function updateLeadAction(formData) {
  await requireUser(STAFF_ROLES);
  const t = await getT();
  const lead = getLead(toId(formData.get("id")));
  if (!lead) return { error: t("common.notFound") };
  const { values, errorKey } = readLeadForm(formData);
  if (errorKey) return { error: t(errorKey) };
  // "won" is set by converting to a student and stays once there is a student.
  if (values.status === "won" && !lead.student_id) return { error: t("leads.errors.wonByConvert") };
  if (lead.student_id) values.status = "won";
  values.group_id = validGroup(values.group_id);
  updateLead(lead.id, values);
  await audit("lead_update", { type: "lead", id: lead.id, name: values.full_name }, { status: values.status });
  revalidatePath("/admin/leads", "layout");
  return { message: t("common.saved") };
}

export async function convertLeadAction(formData) {
  await requireUser(STAFF_ROLES);
  const t = await getT();
  const lead = getLead(toId(formData.get("id")));
  if (!lead) return { error: t("common.notFound") };
  if (lead.student_id) return { error: t("leads.errors.alreadyStudent") };
  const { values, errorKey } = readConvertForm(formData);
  if (errorKey) return { error: t(errorKey) };

  let studentId;
  try {
    // No group picked here: use the group saved on the lead (trial group), if any.
    const groupId = validGroup(values.group_id ?? lead.group_id);
    if (groupId && isGroupFull(groupId)) return { error: t("groups.errors.full", { capacity: getGroup(groupId).capacity }) };
    studentId = convertLead(lead, { username: values.username, password: values.password, groupId, details: values.details });
  } catch (e) {
    if (e?.code === "SQLITE_CONSTRAINT_UNIQUE") return { error: t("users.errors.usernameTaken") };
    throw e;
  }
  await audit("lead_convert", { type: "user", id: studentId });
  revalidatePath("/admin", "layout");
  redirect(`/admin/users/${studentId}?created=1`);
}
