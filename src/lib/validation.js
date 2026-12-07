// Form validation. Each function returns { values } or { errorKey } (an i18n key).

const USERNAME_RE = /^[a-zA-Z0-9._-]{3,32}$/;
const PHONE_RE = /^\+?[0-9 ()-]{7,20}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

import { isValidDate } from "./dates";

export const MAX_SCORE = 100;

const text = (formData, name) => String(formData.get(name) ?? "").trim();

export function readUserForm(formData, { passwordRequired }) {
  const values = {
    full_name: text(formData, "full_name"),
    phone: text(formData, "phone") || null,
    username: text(formData, "username"),
    password: String(formData.get("password") ?? ""),
    role: text(formData, "role"),
  };

  if (!values.full_name || values.full_name.length > 100) return { errorKey: "users.errors.fullName" };
  if (!USERNAME_RE.test(values.username)) return { errorKey: "users.errors.username" };
  if (values.phone && !PHONE_RE.test(values.phone)) return { errorKey: "users.errors.phone" };
  if ((passwordRequired || values.password) && values.password.length < 8) {
    return { errorKey: "users.errors.password" };
  }
  return { values };
}

export function readGroupForm(formData) {
  const fee = text(formData, "monthly_fee");
  const values = {
    name: text(formData, "name"),
    monthly_fee: Number(fee),
    teacher_id: text(formData, "teacher_id") ? Number(text(formData, "teacher_id")) : null,
  };

  if (!values.name || values.name.length > 100) return { errorKey: "groups.errors.name" };
  if (fee === "" || !Number.isInteger(values.monthly_fee) || values.monthly_fee < 0) {
    return { errorKey: "groups.errors.fee" };
  }
  return { values };
}

export function readScheduleForm(formData) {
  const values = {
    weekday: Number(formData.get("weekday")),
    start_time: text(formData, "start_time"),
    end_time: text(formData, "end_time"),
  };

  if (!Number.isInteger(values.weekday) || values.weekday < 1 || values.weekday > 7) {
    return { errorKey: "groups.errors.weekday" };
  }
  if (!TIME_RE.test(values.start_time) || !TIME_RE.test(values.end_time) || values.end_time <= values.start_time) {
    return { errorKey: "groups.errors.time" };
  }
  return { values };
}

export function readHomeworkForm(formData) {
  const values = {
    title: text(formData, "title"),
    description: text(formData, "description") || null,
    due_date: text(formData, "due_date") || null,
  };
  if (!values.title || values.title.length > 200) return { errorKey: "teacher.errors.title" };
  if (values.description && values.description.length > 5000) return { errorKey: "teacher.errors.description" };
  if (values.due_date && !isValidDate(values.due_date)) return { errorKey: "teacher.errors.date" };
  return { values };
}

export function readGradeForm(formData) {
  const score = text(formData, "score");
  const values = {
    student_id: Number(formData.get("student_id")) || null,
    homework_id: Number(formData.get("homework_id")) || null,
    score: Number(score),
    comment: text(formData, "comment") || null,
  };
  if (!values.student_id) return { errorKey: "teacher.errors.student" };
  if (score === "" || !Number.isInteger(values.score) || values.score < 0 || values.score > MAX_SCORE) {
    return { errorKey: "teacher.errors.score" };
  }
  if (values.comment && values.comment.length > 500) return { errorKey: "teacher.errors.comment" };
  return { values };
}
