import { daysUntil } from "@/lib/dates";

// Deadline label of a homework: overdue (red), due today / within 3 days (amber),
// later (plain). done = the student already has a grade, so no warning.
export default function DueBadge({ t, due, done = false }) {
  if (!due) return <span className="shrink-0 rounded-full px-2 py-0.5 text-xs text-muted">{t("teacher.homeworks.noDue")}</span>;
  const days = daysUntil(due);
  let style = "bg-soft text-muted";
  let label = t("teacher.homeworks.due", { date: due });
  if (!done && days < 0) {
    style = "bg-danger-soft text-danger";
    label = t("teacher.homeworks.overdue", { date: due });
  } else if (!done && days === 0) {
    style = "bg-accent-soft text-accent";
    label = t("teacher.homeworks.dueToday");
  } else if (!done && days <= 3) {
    style = "bg-accent-soft text-accent";
    label = t("teacher.homeworks.daysLeft", { count: days });
  }
  return <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${style}`}>{label}</span>;
}
