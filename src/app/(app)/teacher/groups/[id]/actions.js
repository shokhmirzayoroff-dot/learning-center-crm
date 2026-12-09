"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { getT } from "@/i18n";
import { addStudent, isActiveUser, isGroupFull, removeStudent } from "@/lib/groups";
import {
  attendanceSheet,
  getHomework,
  isStudentInGroup,
  requireTeacherGroup,
  saveAttendance,
  saveGrade,
} from "@/lib/teacher";
import { isValidDate, today, yesterday } from "@/lib/dates";
import { notify } from "@/lib/notifications";
import { readGradeForm, readHomeworkForm } from "@/lib/validation";
import { toId } from "@/lib/format";

// Every action re-checks that the group belongs to the logged-in teacher.
const load = (formData) => requireTeacherGroup(formData.get("group_id"));
const base = (group) => `/teacher/groups/${group.id}`;

// ---- Students ----

export async function addGroupStudent(formData) {
  const t = await getT();
  const { group } = await load(formData);
  const studentId = toId(formData.get("student_id"));
  if (!studentId || !isActiveUser(studentId, "student")) return { error: t("groups.errors.student") };
  if (isGroupFull(group.id)) return { error: t("groups.errors.full", { capacity: group.capacity }) };
  addStudent(group.id, studentId);
  revalidatePath(base(group), "layout");
}

export async function removeGroupStudent(formData) {
  const { group } = await load(formData);
  removeStudent(group.id, toId(formData.get("student_id")), formData.get("reason"));
  revalidatePath(base(group), "layout");
}

// ---- Attendance ----

const STATUSES = ["present", "absent", "late"];

export async function saveGroupAttendance(formData) {
  const t = await getT();
  const { group } = await load(formData);
  const date = String(formData.get("date") ?? "");
  if (!isValidDate(date)) return { error: t("teacher.errors.date") };

  // Only students who are in the group now; each needs a valid status.
  const marks = attendanceSheet(group.id, date).map((s) => ({
    studentId: s.id,
    status: String(formData.get(`status_${s.id}`) ?? ""),
  }));
  if (marks.some((m) => !STATUSES.includes(m.status))) return { error: t("teacher.errors.status") };

  saveAttendance(group.id, date, marks);
  notifyAbsences(group, date, marks);
  revalidatePath(`${base(group)}/attendance`);
  return { message: t("teacher.attendance.saved", { date }) };
}

// A student marked absent today or yesterday gets a notice (and a push message).
// Older dates are being filled in later, so nobody is told about them.
// If the mark is changed to present or late, the notice is removed.
function notifyAbsences(group, date, marks) {
  if (date !== today() && date !== yesterday()) return;
  const ref = `${group.id}:${date}`;
  const drop = getDb().prepare("DELETE FROM notifications WHERE user_id = ? AND kind = 'absent' AND ref = ?");
  for (const m of marks) {
    if (m.status === "absent") notify(m.studentId, "absent", ref, { data: { group: group.name, date } });
    else drop.run(m.studentId, ref);
  }
}

// ---- Homeworks ----

export async function createHomework(formData) {
  const t = await getT();
  const { group } = await load(formData);
  const { values, errorKey } = readHomeworkForm(formData);
  if (errorKey) return { error: t(errorKey) };

  getDb()
    .prepare("INSERT INTO homeworks (group_id, title, description, due_date) VALUES (?, ?, ?, ?)")
    .run(group.id, values.title, values.description, values.due_date);
  revalidatePath(base(group), "layout");
  return { message: t("teacher.homeworks.created") };
}

export async function updateHomework(formData) {
  const t = await getT();
  const { group } = await load(formData);
  const homework = getHomework(group.id, toId(formData.get("homework_id")));
  if (!homework) return { error: t("common.notFound") };

  const { values, errorKey } = readHomeworkForm(formData);
  if (errorKey) return { error: t(errorKey) };

  getDb()
    .prepare("UPDATE homeworks SET title = ?, description = ?, due_date = ? WHERE id = ?")
    .run(values.title, values.description, values.due_date, homework.id);
  revalidatePath(base(group), "layout");
  return { message: t("common.saved") };
}

export async function deleteHomework(formData) {
  const { group } = await load(formData);
  // grades.homework_id is ON DELETE SET NULL, so grades stay.
  getDb()
    .prepare("DELETE FROM homeworks WHERE id = ? AND group_id = ?")
    .run(toId(formData.get("homework_id")), group.id);
  revalidatePath(base(group), "layout");
  redirect(`${base(group)}/homeworks`);
}

// ---- Grades ----

export async function addGrade(formData) {
  const t = await getT();
  const { group } = await load(formData);
  const { values, errorKey } = readGradeForm(formData);
  if (errorKey) return { error: t(errorKey) };
  if (!isStudentInGroup(group.id, values.student_id)) return { error: t("teacher.errors.student") };
  if (values.homework_id && !getHomework(group.id, values.homework_id)) return { error: t("common.notFound") };

  const result = saveGrade(group.id, values);
  revalidatePath(`${base(group)}/grades`);
  return { message: t(result === "updated" ? "teacher.grades.updated" : "teacher.grades.created") };
}

export async function deleteGrade(formData) {
  const { group } = await load(formData);
  getDb().prepare("DELETE FROM grades WHERE id = ? AND group_id = ?").run(toId(formData.get("grade_id")), group.id);
  revalidatePath(`${base(group)}/grades`);
}
