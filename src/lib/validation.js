// Form validation. Each function returns { values } or { errorKey } (an i18n key).

import { isValidDate, isValidMonth, today } from "./dates";

export const PAYMENT_METHODS = ["cash", "card", "transfer", "click", "payme", "other"];

const USERNAME_RE = /^[a-zA-Z0-9._-]{3,32}$/;
const PHONE_RE = /^\+?[0-9 ()-]{7,20}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

export const MAX_SCORE = 100;

const text = (formData, name) => String(formData.get(name) ?? "").trim();

// Contact and personal details: used by the admin user form and the profile page.
// Parent phones are only kept for students.
export function readProfileDetails(formData, role) {
  const isStudent = role === "student";
  const values = {
    phone: text(formData, "phone") || null,
    birth_date: text(formData, "birth_date") || null,
    address: text(formData, "address") || null,
    father_phone: isStudent ? text(formData, "father_phone") || null : null,
    mother_phone: isStudent ? text(formData, "mother_phone") || null : null,
  };
  for (const field of ["phone", "father_phone", "mother_phone"]) {
    if (values[field] && !PHONE_RE.test(values[field])) return { errorKey: "users.errors.phone" };
  }
  if (values.birth_date && (!isValidDate(values.birth_date) || values.birth_date > new Date().toISOString().slice(0, 10))) {
    return { errorKey: "profile.errors.birthDate" };
  }
  if (values.address && values.address.length > 200) return { errorKey: "profile.errors.address" };
  // Home address is required for students and teachers; students also need their father's phone.
  if (ADDRESS_ROLES.includes(role) && !values.address) return { errorKey: "profile.errors.addressRequired" };
  if (isStudent && !values.father_phone) return { errorKey: "profile.errors.parentRequired" };
  // A parent account is found by its phone (it must be the child's father's or mother's phone).
  if (role === "parent" && !values.phone) return { errorKey: "parents.errors.phone" };
  return { values };
}

export const ADDRESS_ROLES = ["student", "teacher"];

// Which required details a saved user is missing (records made before these became required).
export function missingDetails(user) {
  const missing = [];
  if (ADDRESS_ROLES.includes(user.role) && !user.address) missing.push("address");
  if (user.role === "student" && !user.father_phone) missing.push("parentPhone");
  return missing;
}

// `role`: the existing user's role when editing; on create it comes from the form.
export function readUserForm(formData, { passwordRequired, role }) {
  const userRole = role ?? text(formData, "role");
  const details = readProfileDetails(formData, userRole);
  if (details.errorKey) return details;

  const values = {
    ...details.values,
    full_name: text(formData, "full_name"),
    username: text(formData, "username"),
    password: String(formData.get("password") ?? ""),
    role: userRole,
  };

  if (!values.full_name || values.full_name.length > 100) return { errorKey: "users.errors.fullName" };
  if (!USERNAME_RE.test(values.username)) return { errorKey: "users.errors.username" };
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
    room: text(formData, "room") || null,
    capacity: text(formData, "capacity") ? Number(text(formData, "capacity")) : null,
    start_date: text(formData, "start_date") || null,
    end_date: text(formData, "end_date") || null,
  };

  if (!values.name || values.name.length > 100) return { errorKey: "groups.errors.name" };
  if (fee === "" || !Number.isInteger(values.monthly_fee) || values.monthly_fee < 0) {
    return { errorKey: "groups.errors.fee" };
  }
  if (values.room && values.room.length > 50) return { errorKey: "groups.errors.room" };
  if (values.capacity !== null && (!Number.isInteger(values.capacity) || values.capacity < 1 || values.capacity > 500)) {
    return { errorKey: "groups.errors.capacity" };
  }
  for (const d of [values.start_date, values.end_date]) if (d && !isValidDate(d)) return { errorKey: "teacher.errors.date" };
  if (values.start_date && values.end_date && values.end_date < values.start_date) return { errorKey: "groups.errors.dates" };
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

export function readPaymentForm(formData) {
  const amount = text(formData, "amount");
  const values = {
    student_id: Number(formData.get("student_id")) || null,
    group_id: Number(formData.get("group_id")) || null,
    month: text(formData, "month"),
    amount: Number(amount),
    status: text(formData, "status"),
    paid_at: text(formData, "paid_at") || null,
    method: text(formData, "method") || null,
    note: text(formData, "note") || null,
  };
  if (!values.student_id || !values.group_id || !isValidMonth(values.month)) return { errorKey: "common.notFound" };
  if (!["paid", "partial", "debt"].includes(values.status)) return { errorKey: "payments.errors.status" };
  if (amount === "" || !Number.isInteger(values.amount) || values.amount < 0) return { errorKey: "payments.errors.amount" };
  if (values.note && values.note.length > 200) return { errorKey: "payments.errors.note" };
  if (values.status === "partial" && values.amount <= 0) return { errorKey: "payments.errors.partial" };
  if (values.status === "paid" || values.status === "partial") {
    values.paid_at ??= today();
    if (!isValidDate(values.paid_at)) return { errorKey: "teacher.errors.date" };
    if (!PAYMENT_METHODS.includes(values.method)) return { errorKey: "payments.errors.method" };
  } else {
    // a debt has no payment date or method
    values.paid_at = null;
    values.method = null;
  }
  return { values };
}

export const LEAD_STATUS_LIST = ["new", "contacted", "trial", "won", "lost"];
export const LEAD_SOURCE_LIST = ["instagram", "telegram", "friend", "banner", "walk_in", "call", "app", "website", "other"];

// A lead (possible student). group_id is checked against real groups by the action.
export function readLeadForm(formData) {
  const values = {
    full_name: text(formData, "full_name"),
    phone: text(formData, "phone"),
    course: text(formData, "course") || null,
    source: text(formData, "source") || null,
    status: text(formData, "status") || "new",
    trial_date: text(formData, "trial_date") || null,
    group_id: Number(formData.get("group_id")) || null,
    note: text(formData, "note") || null,
  };
  if (!values.full_name || values.full_name.length > 100) return { errorKey: "users.errors.fullName" };
  if (!PHONE_RE.test(values.phone)) return { errorKey: "users.errors.phone" };
  if (values.course && values.course.length > 100) return { errorKey: "leads.errors.course" };
  if (values.source && !LEAD_SOURCE_LIST.includes(values.source)) return { errorKey: "leads.errors.source" };
  if (!LEAD_STATUS_LIST.includes(values.status)) return { errorKey: "leads.errors.status" };
  if (values.trial_date && !isValidDate(values.trial_date)) return { errorKey: "teacher.errors.date" };
  if (values.note && values.note.length > 500) return { errorKey: "leads.errors.note" };
  return { values };
}

// Login details for turning a lead into a student.
export function readConvertForm(formData) {
  const values = {
    username: text(formData, "username"),
    password: String(formData.get("password") ?? ""),
    group_id: Number(formData.get("group_id")) || null,
  };
  if (!USERNAME_RE.test(values.username)) return { errorKey: "users.errors.username" };
  if (values.password.length < 8) return { errorKey: "users.errors.password" };
  // The new student's address and parents' phones (the student's own phone comes from the lead).
  const details = readProfileDetails(formData, "student");
  if (details.errorKey) return details;
  values.details = details.values;
  return { values };
}

export const ANNOUNCEMENT_MAX = 500;

export function readAnnouncementForm(formData) {
  const values = { text: text(formData, "text"), group_id: Number(formData.get("group_id")) || null };
  if (!values.text) return { errorKey: "announcements.errors.empty" };
  if (values.text.length > ANNOUNCEMENT_MAX) return { errorKey: "announcements.errors.long" };
  return { values };
}

// Ways a student can pay online (cash is paid at the desk, not reported in the app).
export const ONLINE_METHODS = PAYMENT_METHODS.filter((m) => m !== "cash");
const MAX_AMOUNT = 100_000_000;

// "I paid online" form of a student. Membership in the group is checked by the action.
// An online payment covers 1 to MAX_CLAIM_MONTHS months in a row.
export const MAX_CLAIM_MONTHS = 6;

export function readClaimForm(formData) {
  const amount = text(formData, "amount");
  const values = {
    group_id: Number(formData.get("group_id")) || null,
    month: text(formData, "month"),
    amount: Number(amount),
    method: text(formData, "method"),
    note: text(formData, "note") || null,
    months: Number(text(formData, "months") || 1),
  };
  if (!values.group_id) return { errorKey: "claims.errors.group" };
  if (!Number.isInteger(values.months) || values.months < 1 || values.months > MAX_CLAIM_MONTHS) return { errorKey: "claims.errors.months" };
  if (!isValidMonth(values.month)) return { errorKey: "claims.errors.month" };
  if (!Number.isInteger(values.amount) || values.amount <= 0 || values.amount > MAX_AMOUNT) return { errorKey: "claims.errors.amount" };
  if (!ONLINE_METHODS.includes(values.method)) return { errorKey: "payments.errors.method" };
  if (values.note && values.note.length > 200) return { errorKey: "payments.errors.note" };
  return { values };
}

// Reward of the points shop: name, optional description, cost in points, optional stock.
export function readRewardForm(formData) {
  const stock = text(formData, "stock");
  const values = {
    name: text(formData, "name"),
    description: text(formData, "description") || null,
    cost: Number(text(formData, "cost")),
    stock: stock === "" ? null : Number(stock),
    is_active: formData.get("is_active") ? 1 : 0,
  };
  if (!values.name || values.name.length > 100) return { errorKey: "rewards.errors.name" };
  if (values.description && values.description.length > 300) return { errorKey: "rewards.errors.description" };
  if (!Number.isInteger(values.cost) || values.cost < 1 || values.cost > 100000) return { errorKey: "rewards.errors.cost" };
  if (values.stock != null && (!Number.isInteger(values.stock) || values.stock < 0 || values.stock > 10000)) return { errorKey: "rewards.errors.stock" };
  return { values };
}

// Extra points from a teacher: -100..100 (not 0) with a reason.
export function readBonusForm(formData) {
  const values = {
    student_id: Number(formData.get("student_id")) || null,
    points: Number(text(formData, "points")),
    reason: text(formData, "reason"),
  };
  if (!values.student_id) return { errorKey: "teacher.errors.student" };
  if (!Number.isInteger(values.points) || values.points === 0 || Math.abs(values.points) > 100) return { errorKey: "rewards.errors.bonus" };
  if (!values.reason || values.reason.length > 200) return { errorKey: "rewards.errors.reason" };
  return { values };
}

// ---- Banners and events ----

const PROMO_KIND_LIST = ["ad", "new_group", "offer"];
const PROMO_THEME_LIST = ["indigo", "teal", "amber", "rose", "violet"];
const PROMO_ART_LIST = ["spark", "book", "trophy", "gift", "megaphone", "star", "rocket", "globe"];

// An app path ("/student/rewards") or an https:// address; null when empty.
function readLink(value) {
  if (!value) return { link: null };
  if (/^\/(?!\/)[^\s]*$/.test(value) || /^https:\/\/[^\s]+$/.test(value)) return { link: value.slice(0, 300) };
  return { errorKey: "promos.errors.link" };
}

export function readPromoForm(formData) {
  const values = {
    kind: text(formData, "kind") || "ad",
    title: text(formData, "title"),
    subtitle: text(formData, "subtitle") || null,
    theme: text(formData, "theme") || "indigo",
    art: text(formData, "art") || "spark",
    group_id: Number(formData.get("group_id")) || null,
    link_label: text(formData, "link_label") || null,
    starts_on: text(formData, "starts_on") || null,
    ends_on: text(formData, "ends_on") || null,
    sort: Number(text(formData, "sort") || 0),
    is_active: formData.get("is_active") ? 1 : 0,
  };
  if (!PROMO_KIND_LIST.includes(values.kind) || !PROMO_THEME_LIST.includes(values.theme) || !PROMO_ART_LIST.includes(values.art)) {
    return { errorKey: "common.notFound" };
  }
  if (!values.title || values.title.length > 80) return { errorKey: "promos.errors.title" };
  if (values.subtitle && values.subtitle.length > 160) return { errorKey: "promos.errors.subtitle" };
  if (values.kind === "new_group" && !values.group_id) return { errorKey: "promos.errors.group" };
  if (values.kind !== "new_group") values.group_id = null;
  const { link, errorKey } = readLink(text(formData, "link_url"));
  if (errorKey) return { errorKey };
  values.link_url = link;
  if (values.link_label && values.link_label.length > 30) return { errorKey: "promos.errors.linkLabel" };
  for (const d of [values.starts_on, values.ends_on]) if (d && !isValidDate(d)) return { errorKey: "teacher.errors.date" };
  if (values.starts_on && values.ends_on && values.ends_on < values.starts_on) return { errorKey: "groups.errors.dates" };
  if (!Number.isInteger(values.sort) || values.sort < 0 || values.sort > 999) values.sort = 0;
  return { values };
}

export function readEventForm(formData) {
  const capacity = text(formData, "capacity");
  const values = {
    kind: text(formData, "kind") || "event",
    title: text(formData, "title"),
    description: text(formData, "description") || null,
    date: text(formData, "date"),
    time: text(formData, "time"),
    place: text(formData, "place") || null,
    capacity: capacity === "" ? null : Number(capacity),
    is_public: formData.get("is_public") ? 1 : 0,
    is_active: formData.get("is_active") ? 1 : 0,
  };
  if (!["event", "free_lesson"].includes(values.kind)) return { errorKey: "common.notFound" };
  if (!values.title || values.title.length > 80) return { errorKey: "promos.errors.title" };
  if (values.description && values.description.length > 600) return { errorKey: "events.errors.description" };
  if (!isValidDate(values.date) || !TIME_RE.test(values.time)) return { errorKey: "events.errors.when" };
  if (values.place && values.place.length > 120) return { errorKey: "events.errors.place" };
  if (values.capacity !== null && (!Number.isInteger(values.capacity) || values.capacity < 1 || values.capacity > 10000)) {
    return { errorKey: "events.errors.capacity" };
  }
  values.starts_at = `${values.date} ${values.time}`;
  return { values };
}

// Name + phone from the public site (sign-up for an event, or the contact form).
export function readContactForm(formData) {
  const values = {
    full_name: text(formData, "full_name"),
    phone: text(formData, "phone"),
    note: text(formData, "note") || null,
  };
  if (!values.full_name || values.full_name.length > 100) return { errorKey: "site.errors.name" };
  if (!PHONE_RE.test(values.phone)) return { errorKey: "site.errors.phone" };
  if (values.note && values.note.length > 500) return { errorKey: "site.errors.note" };
  return { values };
}
