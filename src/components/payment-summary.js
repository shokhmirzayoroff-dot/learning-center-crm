import Link from "next/link";
import { getT } from "@/i18n";
import { monthSummary, topDebtors } from "@/lib/payments";
import { formatMoney } from "@/lib/format";
import { Card } from "@/components/ui";
import Avatar from "@/components/avatar";
import MonthFilter from "@/components/month-filter";
import StatCard from "@/components/stat-card";

// Month summary for staff dashboards: key numbers plus a short list of debtors.
export default async function PaymentSummary({ month, extraStats = null }) {
  const t = await getT();
  const s = monthSummary(month);
  const debtors = topDebtors(month);

  return (
    <div className="space-y-4">
      <MonthFilter month={month} label={t("payments.month")} submitLabel={t("dashboard.showMonth")} />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard label={t("dashboard.students")} value={s.students} />
        <StatCard tone="accent" label={t("dashboard.activeGroups")} value={s.activeGroups} />
        <StatCard tone="secondary" label={t("dashboard.collectedMonth", { month })} value={formatMoney(s.collected)} />
        <StatCard tone="danger" label={t("dashboard.debtorsMonth", { month })} value={s.debt_count} />
        {extraStats}
      </div>

      <Card tone="accent" title={t("dashboard.topDebtors")}>
        {debtors.length === 0 ? (
          <p className="text-sm text-muted">{t("dashboard.noDebtors")}</p>
        ) : (
          <ul className="divide-y divide-line">
            {debtors.map((d) => (
              <li key={`${d.student_id}-${d.group_id}`} className="flex items-center justify-between gap-3 py-2">
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar user={{ id: d.student_id, full_name: d.full_name, photo_path: d.photo_path }} size="sm" />
                  <div className="min-w-0">
                    <div className="truncate font-medium">{d.full_name}</div>
                    <div className="truncate text-sm text-muted">{d.group_name}{d.phone && ` · ${d.phone}`}</div>
                  </div>
                </div>
                <span className="shrink-0 font-medium text-danger">{formatMoney(d.amount)}</span>
              </li>
            ))}
          </ul>
        )}
        <Link href={`/admin/payments?month=${month}&status=debt`} className="mt-3 inline-block text-sm font-medium text-primary hover:underline">
          {t("dashboard.allPayments")}
        </Link>
      </Card>
    </div>
  );
}
