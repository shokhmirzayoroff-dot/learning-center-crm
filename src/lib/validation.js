// Form validation. Each function returns { values } or { errorKey } (an i18n key).

const USERNAME_RE = /^[a-zA-Z0-9._-]{3,32}$/;
const PHONE_RE = /^\+?[0-9 ()-]{7,20}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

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
