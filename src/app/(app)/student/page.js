import { requireUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { currentMonth, today, todayWeekday, yesterday } from "@/lib/dates";
import { formatMoney } from "@/lib/format";
import { studentAttendance, studentGrades, studentGroups, studentHomeworks, studentPayments } from "@/lib/student";
import { Card } from "@/components/ui";
import { ActivityFeed, CardRow, HeroButton, HeroCard, IconBubble, QuickActions, SectionTitle, groupByDay } from "@/components/home";
import Icon from "@/components/icons";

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

// Soft colours for the group cards, one after another.
const GROUP_TONES = [
  "from-primary-soft to-surface border-primary",
  "from-secondary-soft to-surface border-secondary",
  "from-accent-soft to-surface border-accent",
];

// Student home: payment card, quick actions, today's lessons, groups, homework,
// activity history, then the full schedule, attendance, grades and payments.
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
  const attendanceRate = lessons ? `${Math.round((attended / lessons) * 100)}%` : "—";
  const avgGrade = grades.length ? Math.round(grades.reduce((s, g) => s + g.score, 0) / grades.length) : "—";
  const unpaid = groups.filter((g) => g.payment_status !== "paid");
  const toPay = unpaid.reduce((s, g) => s + (g.paid_amount ?? g.monthly_fee), 0);
  const paidCount = groups.length - unpaid.length;
  const todayLessons = schedule.filter((s) => s.weekday === todayWeekday());
  const money = (amount) => t("home.money", { amount: formatMoney(amount) });
  const paymentLabel = (p) =>
    [t("payments.paid"), formatMoney(p.paid_amount ?? p.amount), p.method && t(`payments.methods.${p.method}`), p.paid_at]
      .filter(Boolean)
      .join(" · ");

  // History: payments received, grades and attendance, newest first.
  const ATTENDANCE_LOOK = { present: ["checkCircle", "success"], late: ["clock", "accent"], absent: ["alert", "danger"] };
  const activity = [
    ...payments
      .filter((p) => p.status === "paid" && p.paid_at)
      .map((p) => ({
        date: p.paid_at, icon: "wallet", tone: "success", title: t("home.paymentReceived"),
        subtitle: `${p.group_name} · ${p.month}`, value: `+${formatMoney(p.amount)}`, valueTone: "success",
        meta: p.method ? t(`payments.methods.${p.method}`) : null,
      })),
    ...grades.map((g) => ({
      date: g.graded_at, icon: "star", tone: "primary", title: g.homework ?? t("home.newGrade"),
      subtitle: g.group_name, value: g.score, valueTone: "primary", meta: t("home.newGrade"),
    })),
    ...attendance.recent.map((a) => ({
      date: a.lesson_date, icon: ATTENDANCE_LOOK[a.status][0], tone: ATTENDANCE_LOOK[a.status][1],
      title: t("home.lesson"), subtitle: a.group_name,
      value: t(`teacher.attendance.${a.status}`), valueTone: ATTENDANCE_LOOK[a.status][1],
    })),
  ]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 8);
  const days = groupByDay(activity, {
    today: today(), yesterday: yesterday(), todayLabel: t("home.todayLabel"), yesterdayLabel: t("home.yesterdayLabel"),
  });

  return (
    <div className="space-y-7">
      <HeroCard>
        <div className="text-sm text-white/75">{t("home.thisMonth", { month })}</div>
        {groups.length > 0 && toPay === 0 ? (
          <div className="mt-2 flex items-center gap-2 text-2xl font-bold">
            <Icon name="checkCircle" className="h-7 w-7 text-teal-300" strokeWidth={2.2} />
            {t("home.allPaid")}
          </div>
        ) : (
          <>
            <div className="mt-1 text-sm text-white/75">{t("home.toPay")}</div>
            <div className="text-3xl font-bold tracking-tight sm:text-4xl">{money(toPay)}</div>
          </>
        )}
        {groups.length > 0 && (
          <div className="mt-4 max-w-md">
            <div className="h-2 overflow-hidden rounded-full bg-white/20">
              <div className="h-full rounded-full bg-gradient-to-r from-teal-300 to-amber-300" style={{ width: `${(paidCount / groups.length) * 100}%` }} />
            </div>
            <div className="mt-1.5 text-xs text-white/75">{t("home.paidGroups", { paid: paidCount, total: groups.length })}</div>
          </div>
        )}
        <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
          <div className="flex gap-2">
            {[
              [t("home.attendance"), attendanceRate],
              [t("home.averageGrade"), avgGrade],
            ].map(([label, value]) => (
              <div key={label} className="rounded-2xl bg-white/12 px-3.5 py-2 ring-1 ring-white/20 backdrop-blur-sm">
                <div className="text-xs text-white/70">{label}</div>
                <div className="text-lg font-semibold">{value}</div>
              </div>
            ))}
          </div>
          <HeroButton href="#payments">{t("home.paymentHistory")}</HeroButton>
        </div>
      </HeroCard>

      <QuickActions
        items={[
          { href: "#schedule", label: t("home.quick.schedule"), icon: "calendar", tone: "secondary" },
          { href: "#attendance", label: t("home.quick.attendance"), icon: "checkCircle", tone: "success" },
          { href: "#homeworks", label: t("home.quick.homeworks"), icon: "book", tone: "accent" },
          { href: "#grades", label: t("home.quick.grades"), icon: "star", tone: "primary" },
          { href: "#payments", label: t("home.quick.payments"), icon: "wallet", tone: "danger" },
        ]}
      />

      <section className="space-y-3">
        <SectionTitle title={t("home.today")} />
        {todayLessons.length === 0 ? (
          <p className="rounded-2xl bg-secondary-soft px-4 py-3 text-sm text-secondary">{t("home.noLessonsToday")}</p>
        ) : (
          <ul className="grid gap-2 sm:grid-cols-2">
            {todayLessons.map((s, i) => (
              <li key={i} className="flex items-center gap-3 rounded-2xl bg-surface px-4 py-3 ring-1 ring-line">
                <IconBubble icon="clock" tone="secondary" />
                <div className="min-w-0 flex-1 truncate font-medium">{s.group_name}</div>
                <div className="shrink-0 font-semibold text-secondary">{s.start_time}–{s.end_time}</div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-3">
        <SectionTitle title={t("student.groups")} />
        {groups.length === 0 ? (
          <Empty>{t("dashboard.noStudentGroups")}</Empty>
        ) : (
          <CardRow>
            {groups.map((g, i) => (
              <div key={g.id} className={`w-64 shrink-0 snap-start rounded-2xl border-t-4 bg-gradient-to-br p-4 shadow-sm ring-1 ring-line sm:w-auto ${GROUP_TONES[i % 3]}`}>
                <div className="flex items-start justify-between gap-2">
                  <span className="font-semibold">{g.name}</span>
                  <Badge kind={g.payment_status ?? "debt"}>
                    {g.payment_status === "paid" ? t("payments.paid") : t("payments.notRecorded")}
                  </Badge>
                </div>
                <div className="mt-1 text-sm text-muted">{g.teacher ?? "—"}</div>
                <div className="mt-4 text-lg font-bold">{t("student.fee", { amount: formatMoney(g.monthly_fee) })}</div>
              </div>
            ))}
          </CardRow>
        )}
      </section>

      <section className="space-y-3">
        <SectionTitle id="homeworks" title={t("student.homeworks")} />
        {homeworks.length === 0 ? (
          <Empty>{t("teacher.homeworks.empty")}</Empty>
        ) : (
          <CardRow>
            {homeworks.map((h) => (
              <article key={h.id} className="flex w-64 shrink-0 snap-start flex-col rounded-2xl bg-accent-soft p-4 ring-1 ring-line sm:w-auto">
                <div className="flex items-start justify-between gap-2">
                  <IconBubble icon="book" tone="accent" className="h-9 w-9 bg-surface" />
                  {h.score != null ? <Badge kind="paid">{t("student.score", { score: h.score })}</Badge> : <Badge>{t("student.notGraded")}</Badge>}
                </div>
                <h3 className="mt-3 font-semibold">{h.title}</h3>
                {h.description && <p className="mt-1 line-clamp-2 text-sm text-muted">{h.description}</p>}
                <div className="mt-auto pt-3 text-xs text-muted">
                  {h.group_name} · {h.due_date ? t("teacher.homeworks.due", { date: h.due_date }) : t("teacher.homeworks.noDue")}
                </div>
              </article>
            ))}
          </CardRow>
        )}
      </section>

      <section className="space-y-3">
        <SectionTitle title={t("home.history")} />
        <ActivityFeed days={days} empty={t("home.noHistory")} />
      </section>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div id="schedule" className="min-w-0 scroll-mt-20">
          <Card tone="secondary" title={t("student.schedule")}>
            {schedule.length === 0 ? (
              <Empty>{t("student.noSchedule")}</Empty>
            ) : (
              <ul className="space-y-1 text-sm">
                {schedule.map((s, i) => (
                  <li key={i} className={`flex justify-between gap-3 rounded-lg px-2 py-1 ${s.weekday === todayWeekday() ? "bg-surface font-medium" : ""}`}>
                    <span className="w-28 shrink-0 font-medium">{t(`weekdays.${s.weekday}`)}</span>
                    <span className="flex-1 truncate text-muted">{s.group_name}</span>
                    <span className="shrink-0">{s.start_time}–{s.end_time}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <div id="attendance" className="min-w-0 scroll-mt-20">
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
                  {attendance.recent.slice(0, 8).map((a, i) => (
                    <li key={i} className="flex items-center justify-between gap-3 py-1.5">
                      <span>{a.lesson_date} <span className="text-muted">· {a.group_name}</span></span>
                      <Badge kind={a.status}>{t(`teacher.attendance.${a.status}`)}</Badge>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </Card>
        </div>

        <div id="grades" className="min-w-0 scroll-mt-20">
          <Card tone="primary" title={t("student.grades")}>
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
                    <span className="shrink-0 text-lg font-semibold text-primary">{g.score}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <div id="payments" className="min-w-0 scroll-mt-20">
          <Card tone="secondary" title={t("student.payments")}>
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
      </div>
    </div>
  );
}
