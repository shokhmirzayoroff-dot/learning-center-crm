// Text and link of a notification. Plain module: used by the notifications page
// and by push messages sent from a timer (no request there).
import { formatMoney } from "./format.js";

// Where a notice leads when opened.
export function noticeLink(notice) {
  if (notice.kind === "monthly_report") return `/super-admin/reports?month=${notice.ref}`;
  if (notice.kind === "payment_received" || notice.kind === "payment_reminder") return "/student/payments";
  return "/notifications";
}

// The notice's sentence in the language of t, filled with its saved details.
// A reminder reads differently once the payment window is over.
export function noticeText(t, notice) {
  const d = notice.data ?? {};
  const key = notice.kind === "payment_reminder" && d.overdue ? "payment_overdue" : notice.kind;
  return t(`notifications.kinds.${key}`, {
    month: d.month ?? notice.ref,
    group: d.group,
    amount: d.amount != null && formatMoney(d.amount),
    method: d.method && t(`payments.methods.${d.method}`),
    due: d.due,
  });
}
