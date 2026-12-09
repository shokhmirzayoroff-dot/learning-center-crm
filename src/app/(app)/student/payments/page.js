import { requireUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { currentMonth } from "@/lib/dates";
import { formatMoney } from "@/lib/format";
import { dueDate, isBeforeDue } from "@/lib/payments";
import { studentGroups, studentPayments } from "@/lib/student";
import { paginate } from "@/lib/paging";
import { Badge, Empty, ListCard, StudentSubPage } from "@/components/student-ui";
import Pager, { pagerLabels } from "@/components/pager";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("student.payments") };
}

// This month per group (paid / partly paid / pending until the due date / debt), then the history.
export default async function StudentPaymentsPage({ searchParams }) {
  const user = await requireUser(["student"]);
  const t = await getT();
  const month = currentMonth();
  const { groups } = studentGroups(user.id, month);
  const unpaid = isBeforeDue(month) ? "pending" : "debt";
  const paging = paginate(studentPayments(user.id), (await searchParams).page);
  const money = (amount) => t("home.money", { amount: formatMoney(amount) });

  return (
    <StudentSubPage title={t("student.payments")} backLabel={t("nav.dashboard")}>
      <section className="space-y-2">
        <h2 className="flex flex-wrap items-baseline justify-between gap-2 font-semibold">
          {t("home.thisMonth", { month })}
          <span className="text-sm font-normal text-muted">{t("payments.dueOn", { date: dueDate(month) })}</span>
        </h2>
        {groups.length === 0 ? (
          <Empty>{t("dashboard.noStudentGroups")}</Empty>
        ) : (
          <ListCard tone="secondary">
            {groups.map((g) => {
              const status = g.payment_status ?? unpaid;
              return (
                <li key={g.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-3">
                  <div className="min-w-0">
                    <div className="font-medium">{g.name}</div>
                    <div className="text-sm text-muted">
                      {status === "partial"
                        ? t("payments.partialLine", { paid: formatMoney(g.paid_amount), left: formatMoney(g.owed) })
                        : money(g.paid_amount ?? g.monthly_fee)}
                      {(status === "paid" || status === "partial") && g.paid_at && ` · ${g.paid_at}`}
                      {(status === "paid" || status === "partial") && g.method && ` · ${t(`payments.methods.${g.method}`)}`}
                    </div>
                  </div>
                  <Badge kind={status}>{t(`payments.${status}`)}</Badge>
                </li>
              );
            })}
          </ListCard>
        )}
      </section>

      <section className="space-y-2">
        <h2 className="font-semibold">{t("home.history")}</h2>
        {paging.total === 0 ? (
          <Empty>{t("student.noPayments")}</Empty>
        ) : (
          <ListCard>
            {paging.items.map((p, i) => (
              <li key={i} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 text-sm">
                <span>
                  <span className="font-medium">{p.month}</span> <span className="text-muted">· {p.group_name}</span>
                </span>
                <span className="flex items-center gap-2">
                  <span className="font-medium">{formatMoney(p.amount)}</span>
                  <Badge kind={p.status}>
                    {t(`payments.${p.status}`)}
                    {(p.status === "paid" || p.status === "partial") && p.method && ` · ${t(`payments.methods.${p.method}`)}`}
                  </Badge>
                </span>
              </li>
            ))}
          </ListCard>
        )}
        <Pager paging={paging} params={{}} basePath="/student/payments" labels={pagerLabels(t)} />
      </section>
    </StudentSubPage>
  );
}
