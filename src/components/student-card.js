import Link from "next/link";
import { currentMonth } from "@/lib/dates";
import { formatMoney } from "@/lib/format";
import { isBeforeDue } from "@/lib/due";
import { studentAttendance, studentGrades, studentGroups, studentPayments } from "@/lib/student";
import { Badge } from "@/components/student-ui";
import { graduatedGroups, studentPoints } from "@/lib/points";
import Icon from "@/components/icons";

// Everything about one student on the admin's user page: contacts (tap to call),
// groups with this month's payment, attendance, grades and payment history.
export default function StudentCard({ t, user }) {
  const month = currentMonth();
  const { groups } = studentGroups(user.id, month);
  const attendance = studentAttendance(user.id, 8);
  const grades = studentGrades(user.id);
  const payments = studentPayments(user.id, 8);
  const unpaid = isBeforeDue(month) ? "pending" : "debt";

  const lessons = Object.values(attendance.totals).reduce((a, b) => a + b, 0);
  const came = (attendance.totals.present ?? 0) + (attendance.totals.late ?? 0);
  const rate = lessons ? `${Math.round((came / lessons) * 100)}%` : "—";
  const avg = grades.length ? Math.round(grades.reduce((s, g) => s + g.score, 0) / grades.length) : "—";
  const owed = groups.reduce((s, g) => s + g.owed, 0);
  const points = studentPoints(user.id);
  // Certificates: finished groups first, then current ones (a "still studying" certificate).
  const certGroups = [
    ...graduatedGroups(user.id).map((g) => ({ id: g.id, name: g.name, note: t("certificate.graduatedOn", { date: g.date }) })),
    ...groups.map((g) => ({ id: g.id, name: g.name, note: t("certificate.current") })),
  ].filter((g, i, all) => all.findIndex((x) => x.id === g.id) === i);

  const contacts = [
    [t("users.phone"), user.phone],
    [t("profile.fatherPhone"), user.father_phone],
    [t("profile.motherPhone"), user.mother_phone],
  ].filter(([, phone]) => phone);

  const stat = (label, value, tone) => (
    <div className="rounded-2xl bg-surface/80 px-3 py-2 ring-1 ring-line">
      <div className="text-xs text-muted">{label}</div>
      <div className={`text-lg font-bold ${tone}`}>{value}</div>
    </div>
  );

  return (
    <section className="space-y-3 rounded-3xl bg-gradient-to-br from-primary-soft via-surface to-secondary-soft p-4 ring-1 ring-line">
      <h2 className="font-semibold text-primary">{t("studentCard.title")}</h2>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {stat(t("studentCard.groups"), groups.length, "text-primary")}
        {stat(t("rewards.balance"), points.balance, "text-secondary")}
        {stat(t("studentCard.attendance"), rate, "text-secondary")}
        {stat(t("studentCard.avgGrade"), avg, "text-accent")}
        {stat(t("studentCard.owedNow"), formatMoney(owed), owed ? "text-danger" : "text-success")}
      </div>

      {contacts.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {contacts.map(([label, phone]) => (
            <a
              key={label}
              href={`tel:${phone.replace(/[^+\d]/g, "")}`}
              className="inline-flex items-center gap-1.5 rounded-full bg-success-soft px-3 py-1.5 text-sm text-success hover:opacity-90"
            >
              <Icon name="phone" className="h-4 w-4" />
              <span className="font-medium">{label}:</span> {phone}
            </a>
          ))}
        </div>
      )}

      <div className="grid gap-3 md:grid-cols-2">
        <Block title={t("studentCard.groupsMonth", { month })}>
          {groups.length === 0 ? (
            <Empty>{t("dashboard.noStudentGroups")}</Empty>
          ) : (
            groups.map((g) => {
              const status = g.payment_status ?? unpaid;
              return (
                <Row key={g.id}>
                  <Link href={`/admin/groups/${g.id}`} className="min-w-0 truncate font-medium hover:underline">{g.name}</Link>
                  <Badge kind={status}>
                    {status === "partial" ? t("payments.partialLine", { paid: formatMoney(g.paid_amount), left: formatMoney(g.owed) }) : t(`payments.${status}`)}
                  </Badge>
                </Row>
              );
            })
          )}
        </Block>

        <Block title={t("studentCard.payments")} more={{ href: `/admin/payments?q=${encodeURIComponent(user.full_name)}`, label: t("home.all") }}>
          {payments.length === 0 ? (
            <Empty>{t("student.noPayments")}</Empty>
          ) : (
            payments.map((p, i) => (
              <Row key={i}>
                <span className="min-w-0 truncate">{p.month} <span className="text-muted">· {p.group_name}</span></span>
                <span className="flex shrink-0 items-center gap-2">
                  <span className="font-medium">{formatMoney(p.amount)}</span>
                  <Badge kind={p.status}>{t(`payments.${p.status}`)}</Badge>
                </span>
              </Row>
            ))
          )}
        </Block>

        <Block title={t("studentCard.lastLessons")}>
          {attendance.recent.length === 0 ? (
            <Empty>{t("student.noAttendance")}</Empty>
          ) : (
            attendance.recent.map((a, i) => (
              <Row key={i}>
                <span className="min-w-0 truncate">{a.lesson_date} <span className="text-muted">· {a.group_name}</span></span>
                <Badge kind={a.status}>{t(`teacher.attendance.${a.status}`)}</Badge>
              </Row>
            ))
          )}
        </Block>

        <Block title={t("studentCard.lastGrades")}>
          {grades.length === 0 ? (
            <Empty>{t("studentCard.noGrades")}</Empty>
          ) : (
            grades.slice(0, 8).map((g, i) => (
              <Row key={i}>
                <span className="min-w-0 truncate">{g.homework ?? "—"} <span className="text-muted">· {g.group_name}</span></span>
                <span className="shrink-0 font-semibold">{g.score}</span>
              </Row>
            ))
          )}
        </Block>

        <Block title={t("certificate.title")}>
          {certGroups.length === 0 ? (
            <Empty>{t("certificate.none")}</Empty>
          ) : (
            certGroups.map((g) => (
              <Row key={g.id}>
                <span className="min-w-0 truncate">🎓 {g.name} <span className="text-muted">· {g.note}</span></span>
                <a href={`/print/certificate/${g.id}/${user.id}`} target="_blank" className="shrink-0 text-xs font-medium text-primary hover:underline">
                  {t("certificate.open")}
                </a>
              </Row>
            ))
          )}
        </Block>
      </div>
    </section>
  );
}

function Block({ title, more, children }) {
  return (
    <div className="min-w-0 rounded-2xl bg-surface p-3 ring-1 ring-line">
      <div className="mb-1 flex items-baseline justify-between gap-2">
        <h3 className="text-sm font-semibold">{title}</h3>
        {more && <Link href={more.href} className="text-xs font-medium text-primary hover:underline">{more.label}</Link>}
      </div>
      <ul className="divide-y divide-line text-sm">{children}</ul>
    </div>
  );
}

const Row = ({ children }) => <li className="flex items-center justify-between gap-2 py-1.5">{children}</li>;
const Empty = ({ children }) => <li className="py-1.5 text-muted">{children}</li>;
