// Payment window: every month's fee is paid on days 1..PAYMENT_DUE_DAY.
// Plain module (no "server-only") so scripts can use it too.
import { today } from "./dates.js";

// Day of the month by which the month's fee must be paid (PAYMENT_DUE_DAY, default 5: pay on days 1–5).
// Until then an unpaid month is "pending"; after it, "debt".
export const PAYMENT_DUE_DAY = Math.min(Math.max(Number.parseInt(process.env.PAYMENT_DUE_DAY, 10) || 5, 1), 28);

// 'YYYY-MM-DD' due date of a month.
export function dueDate(month) {
  return `${month}-${String(PAYMENT_DUE_DAY).padStart(2, "0")}`;
}

// true while an unpaid month is not overdue yet (today is on or before its due date).
export function isBeforeDue(month) {
  return today() <= dueDate(month);
}
