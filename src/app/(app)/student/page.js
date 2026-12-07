import { requireUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { currentMonth } from "@/lib/dates";
import { formatMoney } from "@/lib/format";
import { studentAttendance, studentGrades, studentGroups, studentHomeworks, studentPayments } from "@/lib/student";
import { Card } from "@/components/ui";
import StatCard from "@/components/stat-card";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("roles.student") };
}

const BADGE = {
  paid: "bg-success-soft text-success",
  debt: "bg-danger-soft text-danger",
  present: "bg-success-soft text-success",
  late: "bg-accent-soft text-accent",
  absent: "bg-danger-soft text-danger",
};

const Badge = ({ kind, children }) => (
  <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${BADGE[kind] ?? "bg-soft text-muted"}`}>{children}</span>
);

const Empty = ({ children }) => <p className="text-sm text-muted">{children}</p>;

export default async function StudentPage() {
  const user = await requireUser(["student"]);
  const t = await getT();
  const month = currentMonth();
  const { groups, schedule } = studentGroups(user.id, month);
  const attendance = studentAttendance(user.id);
  const homeworks = studentHomeworks(user.id);
  const grades = studentGrades(user.id);
  const payments = studentPayments(user.id);

  const lessons = Object.values(attendance.totals).reduce((a, b) => a + b, 0);
  const attended = (attendance.totals.present ?? 0) + (attendance.totals.late ?? 0);
  const avgGrade = grades.length ? Math.round(grades.reduce((s, g) => s + g.score, 0) / grades.length) : null;
  const unpaid = groups.filter((g) => g.payment_status !== "paid");
  const paymentLabel = (p) =>
    [t("payments.paid"), formatMoney(p.paid_amount ?? p.amount), p.method && t(`payments.methods.${p.method}`), p.paid_at]
      .filter(Boolean)
      .join(" · ");

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">{t("dashboard.welcome", { name: user.full_name })}</h1>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard label={t("student.groups")} value={groups.length} />
        <StatCard tone="secondary" label={t("student.attendanceRate")} value={lessons ? `${Math.round((attended / lessons) * 100)}%` : "—"} />
        <StatCard tone="accent" label={t("student.averageGrade")} value={avgGrade ?? "—"} />
        <StatCard
          tone={unpaid.length ? "danger" : "secondary"}
          label={t("student.toPay", { month })}
          value={formatMoney(unpaid.reduce((s, g) => s + (g.paid_amount ?? g.monthly_fee), 0))}
        />
      </div>

      <Card tone="primary" title={t("student.groups")}>
        {groups.length === 0 ? (
          <Empty>{t("dashboard.noStudentGroups")}</Empty>
        ) : (
          <ul className="divide-y divide-line">
            {groups.map((g) => (
              <li key={g.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <div className="min-w-0">
                  <div className="font-medium">{g.name}</div>
                  <div className="text-sm text-muted">
                    {[g.teacher, t("student.fee", { amount: formatMoney(g.monthly_fee) })].filter(Boolean).join(" · ")}
                  </div>
                </div>
                <Badge kind={g.payment_status ?? "debt"}>
                  {month}: {g.payment_status === "paid" ? paymentLabel(g) : t("payments.notRecorded")}
                </Badge>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card tone="secondary" title={t("student.schedule")}>
          {schedule.length === 0 ? (
            <Empty>{t("student.noSchedule")}</Empty>
          ) : (
            <ul className="space-y-1 text-sm">
              {schedule.map((s, i) => (
                <li key={i} className="flex justify-between gap-3">
                  <span className="w-28 shrink-0 font-medium">{t(`weekdays.${s.weekday}`)}</span>
                  <span className="flex-1 truncate text-muted">{s.group_name}</span>
                  <span className="shrink-0">{s.start_time}–{s.end_time}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card tone="accent" title={t("student.attendance")}>
          {lessons === 0 ? (
            <Empty>{t("student.noAttendance")}</Empty>
          ) : (
            <>
              <div className="mb-3 flex flex-wrap gap-2">
                {["present", "late", "absent"].map((s) => (
                  <Badge key={s} kind={s}>{t(`teacher.attendance.${s}`)}: {attendance.totals[s] ?? 0}</Badge>
                ))}
              </div>
              <ul className="divide-y divide-line text-sm">
                {attendance.recent.map((a, i) => (
                  <li key={i} className="flex items-center justify-between gap-3 py-1.5">
                    <span>{a.lesson_date} <span className="text-muted">· {a.group_name}</span></span>
                    <Badge kind={a.status}>{t(`teacher.attendance.${a.status}`)}</Badge>
                  </li>
                ))}
              </ul>
            </>
          )}
        </Card>

        <Card tone="primary" title={t("student.homeworks")}>
          {homeworks.length === 0 ? (
            <Empty>{t("teacher.homeworks.empty")}</Empty>
          ) : (
            <ul className="divide-y divide-line">
              {homeworks.map((h) => (
                <li key={h.id} className="py-2">
                  <div className="flex items-start justify-between gap-3">
                    <span className="font-medium">{h.title}</span>
                    {h.score != null ? (
                      <Badge kind="paid">{t("student.score", { score: h.score })}</Badge>
                    ) : (
                      <Badge>{t("student.notGraded")}</Badge>
                    )}
                  </div>
                  <div className="text-sm text-muted">
                    {h.group_name} · {h.due_date ? t("teacher.homeworks.due", { date: h.due_date }) : t("teacher.homeworks.noDue")}
                  </div>
                  {h.description && <p className="mt-1 whitespace-pre-line text-sm">{h.description}</p>}
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card tone="secondary" title={t("student.grades")}>
          {grades.length === 0 ? (
            <Empty>{t("teacher.grades.empty")}</Empty>
          ) : (
            <ul className="divide-y divide-line text-sm">
              {grades.map((g, i) => (
                <li key={i} className="flex items-start justify-between gap-3 py-2">
                  <div className="min-w-0">
                    <div className="font-medium">{g.homework ?? t("teacher.grades.noHomework")}</div>
                    <div className="text-muted">
                      {g.group_name} · {g.graded_at.slice(0, 10)}{g.comment && ` · ${g.comment}`}
                    </div>
                  </div>
                  <span className="shrink-0 text-lg font-semibold text-secondary">{g.score}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card tone="accent" title={t("student.payments")}>
        {payments.length === 0 ? (
          <Empty>{t("student.noPayments")}</Empty>
        ) : (
          <ul className="divide-y divide-line text-sm">
            {payments.map((p, i) => (
              <li key={i} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span>
                  <span className="font-medium">{p.month}</span> <span className="text-muted">· {p.group_name}</span>
                </span>
                <Badge kind={p.status}>
                  {p.status === "paid" ? paymentLabel(p) : `${t("payments.debt")} · ${formatMoney(p.amount)}`}
                </Badge>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
