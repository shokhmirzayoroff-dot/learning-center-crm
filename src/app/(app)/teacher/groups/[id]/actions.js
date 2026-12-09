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
  saveLesson,
} from "@/lib/teacher";
import { readHomeworkFile, removeHomeworkFile, storeHomeworkFile } from "@/lib/homework-files";
import { isValidDate, today, yesterday } from "@/lib/dates";
import { notify } from "@/lib/notifications";
import { readBonusForm, readGradeForm, readHomeworkForm } from "@/lib/validation";
import { addBonus } from "@/lib/points";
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
  const topic = String(formData.get("topic") ?? "").trim().slice(0, 200) || null;
  const notes = String(formData.get("notes") ?? "").trim().slice(0, 2000) || null;

  saveAttendance(group.id, date, marks);
  saveLesson(group.id, date, topic, notes);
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
  const upload = await readHomeworkFile(formData.get("file"));
  if (upload.errorKey) return { error: t(upload.errorKey) };

  const stored = upload.buf ? storeHomeworkFile(group.id, upload) : null;
  const id = getDb()
    .prepare("INSERT INTO homeworks (group_id, title, description, due_date, file_path, file_name) VALUES (?, ?, ?, ?, ?, ?)")
    .run(group.id, values.title, values.description, values.due_date, stored, stored && upload.name).lastInsertRowid;
  notifyNewHomework(group, id, values);
  revalidatePath(base(group), "layout");
  return { message: t("teacher.homeworks.created") };
}

// Every student of the group gets a notice (and a push message) about new homework.
function notifyNewHomework(group, homeworkId, values) {
  const students = getDb().prepare("SELECT student_id FROM group_students WHERE group_id = ?").pluck().all(group.id);
  const data = { group: group.name, text: values.title, due: values.due_date };
  for (const studentId of students) notify(studentId, "homework_new", String(homeworkId), { data });
}

export async function updateHomework(formData) {
  const t = await getT();
  const { group } = await load(formData);
  const homework = getHomework(group.id, toId(formData.get("homework_id")));
  if (!homework) return { error: t("common.notFound") };

  const { values, errorKey } = readHomeworkForm(formData);
  if (errorKey) return { error: t(errorKey) };
  const upload = await readHomeworkFile(formData.get("file"));
  if (upload.errorKey) return { error: t(upload.errorKey) };

  // A new file replaces the old one; the checkbox removes it.
  let filePath = homework.file_path;
  let fileName = homework.file_name;
  if (upload.buf || formData.get("remove_file")) {
    removeHomeworkFile(homework.file_path);
    filePath = upload.buf ? storeHomeworkFile(group.id, upload) : null;
    fileName = upload.buf ? upload.name : null;
  }
  getDb()
    .prepare("UPDATE homeworks SET title = ?, description = ?, due_date = ?, file_path = ?, file_name = ? WHERE id = ?")
    .run(values.title, values.description, values.due_date, filePath, fileName, homework.id);
  revalidatePath(base(group), "layout");
  return { message: t("common.saved") };
}

export async function deleteHomework(formData) {
  const { group } = await load(formData);
  const homework = getHomework(group.id, toId(formData.get("homework_id")));
  if (homework) {
    const db = getDb();
    // grades.homework_id is ON DELETE SET NULL, so grades stay.
    db.prepare("DELETE FROM homeworks WHERE id = ?").run(homework.id);
    db.prepare("DELETE FROM notifications WHERE kind = 'homework_new' AND ref = ?").run(String(homework.id));
    removeHomeworkFile(homework.file_path);
  }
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

// ---- Extra points ----

export async function addBonusAction(formData) {
  const t = await getT();
  const { user, group } = await load(formData);
  const { values, errorKey } = readBonusForm(formData);
  if (errorKey) return { error: t(errorKey) };
  if (!isStudentInGroup(group.id, values.student_id)) return { error: t("teacher.errors.student") };
  addBonus({ studentId: values.student_id, groupId: group.id, points: values.points, reason: values.reason, createdBy: user.id });
  revalidatePath(`${base(group)}/rating`);
  return { message: t("rewards.bonusSaved") };
}
