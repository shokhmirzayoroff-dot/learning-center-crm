// Dates in the learning center's time zone (default Asia/Tashkent, override with APP_TIMEZONE).
const TIME_ZONE = process.env.APP_TIMEZONE || "Asia/Tashkent";

// 'YYYY-MM-DD'
export function today() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(new Date());
}

// 'YYYY-MM'
export function currentMonth() {
  return today().slice(0, 7);
}

// true for a real calendar date in 'YYYY-MM-DD' form.
export function isValidDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value ?? "")) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

// true for 'YYYY-MM' with a real month (years 2000-2099: a URL like ?month=0001-01
// would otherwise reach JS dates, which read years below 100 as 19xx).
export function isValidMonth(value) {
  return /^20\d{2}-(0[1-9]|1[0-2])$/.test(value ?? "");
}

// A valid 'YYYY-MM' from a URL param, or the current month.
export function pickMonth(value) {
  return isValidMonth(value) ? value : currentMonth();
}

// '2026-01', -1 -> '2025-12'
export function shiftMonth(month, delta) {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1 + delta, 1)).toISOString().slice(0, 7);
}

// Day of the week of a 'YYYY-MM-DD' date: 1 = Monday ... 7 = Sunday.
export function weekdayOf(date) {
  return new Date(`${date}T00:00:00Z`).getUTCDay() || 7;
}

// The date `days` days before (negative) or after a 'YYYY-MM-DD' date.
export function shiftDate(date, days) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

// Day of the week of today(): 1 = Monday ... 7 = Sunday (same as group_schedules.weekday).
export function todayWeekday() {
  return new Date(`${today()}T00:00:00Z`).getUTCDay() || 7;
}

// 'YYYY-MM-DD' of yesterday in the app time zone.
export function yesterday() {
  const d = new Date(`${today()}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

// SQLite UTC time ('YYYY-MM-DD HH:MM:SS') -> 'YYYY-MM-DD HH:MM' in the app time zone.
export function localDateTime(utc) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", hourCycle: "h23",
    })
      .formatToParts(new Date(`${utc.replace(" ", "T")}Z`))
      .map((p) => [p.type, p.value]),
  );
  return `${parts.year}-${parts.month}-${parts.day} ${parts.hour}:${parts.minute}`;
}

// Whole days from today() to a 'YYYY-MM-DD' date: 0 = today, negative = already past.
export function daysUntil(date) {
  return Math.round((Date.parse(`${date}T00:00:00Z`) - Date.parse(`${today()}T00:00:00Z`)) / 86400000);
}
