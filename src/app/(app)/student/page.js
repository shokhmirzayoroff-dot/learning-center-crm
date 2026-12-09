import { requireStudentView } from "@/lib/student-view";
import { getT } from "@/i18n";
import { currentMonth, today, todayWeekday, yesterday } from "@/lib/dates";
import { formatMoney } from "@/lib/format";
import { studentAttendance, studentGrades, studentGroups, studentHomeworks, studentPayments } from "@/lib/student";
import { ActivityFeed, CardRow, HeroButton, HeroCard, IconBubble, QuickActions, SectionTitle, groupByDay } from "@/components/home";
import Icon from "@/components/icons";
import { Badge, Empty } from "@/components/student-ui";
import PushToggle from "@/components/push-toggle";
import { vapidKeys } from "@/lib/push";
import { pushLabels } from "@/lib/push-labels";
import { dueDate, isBeforeDue } from "@/lib/payments";
import DueBadge from "@/components/due-badge";
import { HomeEvents, HomePromos } from "@/components/home-promos";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("roles.student") };
}

// A parent account whose phone is not yet any student's father's / mother's phone.
function ParentWithoutChildren({ user, t }) {
  return (
    <div className="space-y-7">
      <HomePromos user={user} t={t} />
      <div className="flex flex-col items-center gap-3 rounded-3xl bg-surface px-6 py-12 text-center ring-1 ring-line">
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-primary-soft text-primary">
          <Icon name="users" className="h-8 w-8" />
        </span>
        <h1 className="text-lg font-semibold">{t("parents.noChildrenTitle")}</h1>
        <p className="max-w-sm text-sm text-muted">{t("parents.noChildren")}</p>
      </div>
      <HomeEvents user={user} t={t} />
    </div>
  );
}

// Soft colours for the group cards, one after another.
const GROUP_TONES = [
  "from-primary-soft to-surface border-primary",
  "from-secondary-soft to-surface border-secondary",
  "from-accent-soft to-surface border-accent",
];

// Student home: payment card, quick actions, today's lessons, groups, homework
// and activity history. Full lists live on /student/schedule, attendance,
// homeworks, grades and payments.
export default async function StudentPage() {
  const { user, student } = await requireStudentView({ allowEmpty: true });
  const t = await getT();
  if (!student) return <ParentWithoutChildren user={user} t={t} />;
  const month = currentMonth();
  const { groups, schedule } = studentGroups(student.id, month);
  const attendance = studentAttendance(student.id);
  const homeworks = studentHomeworks(student.id, 6);
  const grades = studentGrades(student.id);
  const payments = studentPayments(student.id, 12);
  const unpaidStatus = isBeforeDue(month) ? "pending" : "debt";

  const lessons = Object.values(attendance.totals).reduce((a, b) => a + b, 0);
  const attended = (attendance.totals.present ?? 0) + (attendance.totals.late ?? 0);
  const attendanceRate = lessons ? `${Math.round((attended / lessons) * 100)}%` : "—";
  const avgGrade = grades.length ? Math.round(grades.reduce((s, g) => s + g.score, 0) / grades.length) : "—";
  const unpaid = groups.filter((g) => g.owed > 0);
  const toPay = unpaid.reduce((s, g) => s + g.owed, 0);
  const paidCount = groups.length - unpaid.length;
  const todayLessons = schedule.filter((s) => s.weekday === todayWeekday());
  const money = (amount) => t("home.money", { amount: formatMoney(amount) });

  // History: payments received, grades and attendance, newest first.
  const ATTENDANCE_LOOK = { present: ["checkCircle", "success"], late: ["clock", "accent"], absent: ["alert", "danger"] };
  const activity = [
    ...payments
      .filter((p) => (p.status === "paid" || p.status === "partial") && p.paid_at)
      .map((p) => ({
        date: p.paid_at, icon: "wallet", tone: "success", title: t("home.paymentReceived"),
        subtitle: `${p.group_name} · ${p.month}`, value: `+${formatMoney(p.amount)}`, valueTone: "success",
        meta: [p.status === "partial" && t("payments.partial"), p.method && t(`payments.methods.${p.method}`)].filter(Boolean).join(" · ") || null,
      })),
    ...grades.slice(0, 10).map((g) => ({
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
      <HomePromos user={user} t={t} />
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
            <div className="mt-1 text-xs text-white/75">{t("payments.dueOn", { date: dueDate(month) })}</div>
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
          {toPay > 0 ? (
            <HeroButton href="/student/payments#pay">{t("claims.heroButton")}</HeroButton>
          ) : (
            <HeroButton href="/student/payments">{t("home.paymentHistory")}</HeroButton>
          )}
        </div>
      </HeroCard>

      <PushToggle variant="card" publicKey={vapidKeys().publicKey} labels={pushLabels(t)} />

      <QuickActions
        cols="sm:grid-cols-4 lg:grid-cols-8"
        items={[
          { href: "/student/schedule", label: t("home.quick.schedule"), icon: "calendar", tone: "secondary" },
          { href: "/student/attendance", label: t("home.quick.attendance"), icon: "checkCircle", tone: "success" },
          { href: "/student/homeworks", label: t("home.quick.homeworks"), icon: "book", tone: "accent" },
          { href: "/student/grades", label: t("home.quick.grades"), icon: "star", tone: "primary" },
          { href: "/student/payments", label: t("home.quick.payments"), icon: "wallet", tone: "danger" },
          { href: "/student/rating", label: t("rating.title"), icon: "trophy", tone: "secondary" },
          { href: "/student/rewards", label: t("rewards.short"), icon: "gift", tone: "accent" },
          { href: "/notes", label: t("notes.title"), icon: "compose", tone: "primary" },
        ]}
      />

      <section className="space-y-3">
        <SectionTitle title={t("home.today")} href="/student/schedule" moreLabel={t("home.all")} />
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
        <SectionTitle title={t("student.groups")} href="/student/payments" moreLabel={t("home.quick.payments")} />
        {groups.length === 0 ? (
          <Empty>{t("dashboard.noStudentGroups")}</Empty>
        ) : (
          <CardRow>
            {groups.map((g, i) => (
              <div key={g.id} className={`w-64 shrink-0 snap-start rounded-2xl border-t-4 bg-gradient-to-br p-4 shadow-sm ring-1 ring-line sm:w-auto ${GROUP_TONES[i % 3]}`}>
                <div className="flex items-start justify-between gap-2">
                  <span className="font-semibold">{g.name}</span>
                  <Badge kind={g.payment_status ?? unpaidStatus}>
                    {t(`payments.${g.payment_status ?? unpaidStatus}`)}
                  </Badge>
                </div>
                <div className="mt-1 text-sm text-muted">{g.teacher ?? "—"}</div>
                <div className="mt-4 text-lg font-bold">{t("student.fee", { amount: formatMoney(g.monthly_fee) })}</div>
                {g.discount > 0 && <div className="text-xs font-medium text-secondary">{t("groups.discountBadge", { amount: formatMoney(g.discount) })}</div>}
              </div>
            ))}
          </CardRow>
        )}
      </section>

      <section className="space-y-3">
        <SectionTitle title={t("student.homeworks")} href="/student/homeworks" moreLabel={t("home.all")} />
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
                <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-3 text-xs text-muted">
                  <span>
                    {h.group_name}
                    {h.file_name && " · 📎"}
                  </span>
                  <DueBadge t={t} due={h.due_date} done={h.score != null} />
                </div>
              </article>
            ))}
          </CardRow>
        )}
      </section>

      <HomeEvents user={user} t={t} />

      <section className="space-y-3">
        <SectionTitle title={t("home.history")} />
        <ActivityFeed days={days} empty={t("home.noHistory")} />
      </section>

    </div>
  );
}
