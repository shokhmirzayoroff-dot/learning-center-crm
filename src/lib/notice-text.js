// Text and link of a notification. Plain module: used by the notifications page
// and by push messages sent from a timer (no request there).
import { formatMoney } from "./format.js";

// Where a notice leads when opened.
export function noticeLink(notice) {
  if (notice.kind === "payment_claim") return "/admin/payments/claims";
  if (notice.kind === "claim_rejected") return "/student/payments#pay";
  if (notice.kind === "absent") return "/student/attendance";
  if (notice.kind === "homework_new") return "/student/homeworks";
  if (notice.kind === "reward_request") return "/admin/rewards";
  if (["reward_given", "reward_rejected", "points_bonus"].includes(notice.kind)) return "/student/rewards";
  if (notice.kind === "monthly_report") return `/super-admin/reports?month=${notice.ref}`;
  if (["payment_received", "payment_partial", "payment_reminder"].includes(notice.kind)) return "/student/payments";
  return "/notifications";
}

// The notice's sentence in the language of t, filled with its saved details.
// A reminder reads differently once the payment window is over.
export function noticeText(t, notice) {
  const d = notice.data ?? {};
  const key =
    notice.kind === "payment_reminder" && d.overdue ? "payment_overdue"
    : notice.kind === "announcement" && d.group ? "announcement_group"
    : notice.kind;
  const text = t(`notifications.kinds.${key}`, {
    month: d.month ?? notice.ref,
    group: d.group,
    amount: d.amount != null && formatMoney(d.amount),
    remaining: d.remaining != null && formatMoney(d.remaining),
    method: d.method && t(`payments.methods.${d.method}`),
    due: d.due,
    text: d.text,
    student: d.student,
    reason: d.reason,
    points: d.points > 0 ? `+${d.points}` : d.points,
    date: d.date,
  });
  // A parent's copy of their child's notice starts with the child's name.
  return d.child ? `${d.child}: ${text}` : text;
}
