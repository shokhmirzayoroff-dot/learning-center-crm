"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { STAFF_ROLES } from "@/lib/permissions";
import {
  addStudent,
  findConflicts,
  getGroup,
  isActiveUser,
  isGroupFull,
  removeStudent,
  setDiscount,
  transferStudent,
} from "@/lib/groups";
import { readGroupForm, readScheduleForm } from "@/lib/validation";
import { toId } from "@/lib/format";
import { isStudentInGroup } from "@/lib/teacher";
import { audit } from "@/lib/audit";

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
    .prepare(
      `INSERT INTO groups (name, teacher_id, monthly_fee, room, capacity, start_date, end_date)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(values.name, values.teacher_id, values.monthly_fee, values.room, values.capacity, values.start_date, values.end_date)
    .lastInsertRowid;
  await audit("group_create", { type: "group", id, name: values.name }, { fee: values.monthly_fee });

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
    .prepare(
      `UPDATE groups SET name = ?, teacher_id = ?, monthly_fee = ?, room = ?, capacity = ?, start_date = ?, end_date = ?
       WHERE id = ?`,
    )
    .run(values.name, values.teacher_id, values.monthly_fee, values.room, values.capacity, values.start_date, values.end_date, group.id);
  await audit("group_update", { type: "group", id: group.id, name: values.name }, group.monthly_fee !== values.monthly_fee ? { fee: values.monthly_fee, oldFee: group.monthly_fee } : null);
  refresh(group.id);
  return { message: t("common.saved") };
}

export async function addScheduleItem(formData) {
  const t = await getT();
  const group = await loadGroup(formData);
  if (!group) return { error: t("common.notFound") };

  const { values, errorKey } = readScheduleForm(formData);
  if (errorKey) return { error: t(errorKey) };

  // Same teacher or room busy at that time: warn, and save only when confirmed.
  const conflicts = findConflicts(group, values);
  if (conflicts.length && formData.get("force") !== "1") {
    const list = conflicts
      .map((c) => `${c.group_name} ${c.start_time}–${c.end_time} (${c.same_teacher ? c.teacher : t("groups.roomLabel", { room: c.room })})`)
      .join("; ");
    return { error: t("groups.errors.conflict", { list }) };
  }

  getDb()
    .prepare("INSERT INTO group_schedules (group_id, weekday, start_time, end_time) VALUES (?, ?, ?, ?)")
    .run(group.id, values.weekday, values.start_time, values.end_time);
  await audit("schedule_add", { type: "group", id: group.id }, { weekday: values.weekday, time: `${values.start_time}–${values.end_time}` });
  refresh(group.id);
}

export async function removeScheduleItem(formData) {
  const group = await loadGroup(formData);
  if (!group) return;
  getDb()
    .prepare("DELETE FROM group_schedules WHERE id = ? AND group_id = ?")
    .run(toId(formData.get("schedule_id")), group.id);
  await audit("schedule_remove", { type: "group", id: group.id });
  refresh(group.id);
}

export async function addStudentToGroup(formData) {
  const t = await getT();
  const group = await loadGroup(formData);
  if (!group) return { error: t("common.notFound") };

  const studentId = toId(formData.get("student_id"));
  if (!studentId || !isActiveUser(studentId, "student")) return { error: t("groups.errors.student") };
  if (isGroupFull(group.id)) return { error: t("groups.errors.full", { capacity: group.capacity }) };

  addStudent(group.id, studentId);
  await audit("student_add", { type: "user", id: studentId }, { group: group.name });
  refresh(group.id);
}

// Discount in UZS off this group's monthly fee for one student (0 = none).
export async function setStudentDiscount(formData) {
  const t = await getT();
  const group = await loadGroup(formData);
  if (!group) return { error: t("common.notFound") };
  const raw = String(formData.get("discount") ?? "").trim();
  const amount = raw === "" ? 0 : Number(raw);
  if (!Number.isInteger(amount) || amount < 0 || amount > group.monthly_fee) {
    return { error: t("groups.errors.discount", { fee: group.monthly_fee }) };
  }
  setDiscount(group.id, toId(formData.get("student_id")), amount);
  await audit("discount_set", { type: "user", id: toId(formData.get("student_id")) }, { group: group.name, amount });
  refresh(group.id);
  revalidatePath("/admin/payments");
  return { message: t("common.saved") };
}

export async function removeStudentFromGroup(formData) {
  const group = await loadGroup(formData);
  if (!group) return;
  removeStudent(group.id, toId(formData.get("student_id")), formData.get("reason"));
  await audit("student_remove", { type: "user", id: toId(formData.get("student_id")) }, { group: group.name, reason: String(formData.get("reason") ?? "left") });
  refresh(group.id);
}

// Moves a student from this group to another one.
export async function transferStudentAction(formData) {
  const t = await getT();
  const group = await loadGroup(formData);
  if (!group) return { error: t("common.notFound") };
  const target = getGroup(toId(formData.get("to_group_id")));
  if (!target || target.id === group.id) return { error: t("groups.errors.transferTarget") };
  if (isStudentInGroup(target.id, toId(formData.get("student_id")))) return { error: t("groups.errors.inTarget") };
  if (isGroupFull(target.id)) return { error: t("groups.errors.full", { capacity: target.capacity }) };
  transferStudent(group.id, target.id, toId(formData.get("student_id")));
  await audit("student_transfer", { type: "user", id: toId(formData.get("student_id")) }, { from: group.name, to: target.name });
  refresh(group.id);
  refresh(target.id);
  revalidatePath("/admin/payments");
  return { message: t("groups.transferred", { group: target.name }) };
}
