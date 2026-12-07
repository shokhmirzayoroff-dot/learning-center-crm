"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { STAFF_ROLES } from "@/lib/permissions";
import { getGroup } from "@/lib/groups";
import { readGroupForm, readScheduleForm } from "@/lib/validation";
import { toId } from "@/lib/format";

const isActiveUser = (id, role) =>
  Boolean(getDb().prepare("SELECT 1 FROM users WHERE id = ? AND role = ? AND is_active = 1").get(id, role));

// Every group action: check access, then find the group from the hidden "group_id" field.
async function loadGroup(formData) {
  await requireUser(STAFF_ROLES);
  return getGroup(toId(formData.get("group_id")));
}

const refresh = (groupId) => revalidatePath(`/admin/groups/${groupId}`);

export async function createGroup(formData) {
  await requireUser(STAFF_ROLES);
  const t = await getT();
  const { values, errorKey } = readGroupForm(formData);
  if (errorKey) return { error: t(errorKey) };
  if (values.teacher_id && !isActiveUser(values.teacher_id, "teacher")) return { error: t("groups.errors.teacher") };

  const id = getDb()
    .prepare("INSERT INTO groups (name, teacher_id, monthly_fee) VALUES (?, ?, ?)")
    .run(values.name, values.teacher_id, values.monthly_fee).lastInsertRowid;

  redirect(`/admin/groups/${id}?created=1`);
}

export async function updateGroup(formData) {
  const t = await getT();
  const group = await loadGroup(formData);
  if (!group) return { error: t("common.notFound") };

  const { values, errorKey } = readGroupForm(formData);
  if (errorKey) return { error: t(errorKey) };
  // Keep the current teacher even if they were deactivated later; only a new choice must be active.
  if (values.teacher_id && values.teacher_id !== group.teacher_id && !isActiveUser(values.teacher_id, "teacher")) {
    return { error: t("groups.errors.teacher") };
  }

  getDb()
    .prepare("UPDATE groups SET name = ?, teacher_id = ?, monthly_fee = ? WHERE id = ?")
    .run(values.name, values.teacher_id, values.monthly_fee, group.id);
  refresh(group.id);
  return { message: t("common.saved") };
}

export async function addScheduleItem(formData) {
  const t = await getT();
  const group = await loadGroup(formData);
  if (!group) return { error: t("common.notFound") };

  const { values, errorKey } = readScheduleForm(formData);
  if (errorKey) return { error: t(errorKey) };

  getDb()
    .prepare("INSERT INTO group_schedules (group_id, weekday, start_time, end_time) VALUES (?, ?, ?, ?)")
    .run(group.id, values.weekday, values.start_time, values.end_time);
  refresh(group.id);
}

export async function removeScheduleItem(formData) {
  const group = await loadGroup(formData);
  if (!group) return;
  getDb()
    .prepare("DELETE FROM group_schedules WHERE id = ? AND group_id = ?")
    .run(toId(formData.get("schedule_id")), group.id);
  refresh(group.id);
}

export async function addStudentToGroup(formData) {
  const t = await getT();
  const group = await loadGroup(formData);
  if (!group) return { error: t("common.notFound") };

  const studentId = toId(formData.get("student_id"));
  if (!studentId || !isActiveUser(studentId, "student")) return { error: t("groups.errors.student") };

  getDb()
    .prepare("INSERT OR IGNORE INTO group_students (group_id, student_id) VALUES (?, ?)")
    .run(group.id, studentId);
  refresh(group.id);
}

export async function removeStudentFromGroup(formData) {
  const group = await loadGroup(formData);
  if (!group) return;
  getDb()
    .prepare("DELETE FROM group_students WHERE group_id = ? AND student_id = ?")
    .run(group.id, toId(formData.get("student_id")));
  refresh(group.id);
}
