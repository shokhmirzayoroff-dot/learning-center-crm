import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { pickMonth } from "@/lib/dates";
import { formatMoney } from "@/lib/format";
import { monthlyReport } from "@/lib/reports";
import { Card, PageHeader } from "@/components/ui";
import Avatar from "@/components/avatar";
import Icon from "@/components/icons";
import MonthFilter from "@/components/month-filter";
import StatCard from "@/components/stat-card";
import ReportTabs from "@/components/report-tabs";

const EVENT_TONE = { joined: "primary", left: "danger", graduated: "secondary" };
const EVENT_BADGE = {
  joined: "bg-primary-soft text-primary",
  left: "bg-danger-soft text-danger",
  graduated: "bg-secondary-soft text-secondary",
};

export async function generateMetadata() {
  const t = await getT();
  return { title: t("reports.title") };
}

// Monthly report: super admin only.
export default async function ReportsPage({ searchParams }) {
  await requireUser(["super_admin"]);
  const t = await getT();
  const month = pickMonth((await searchParams).month);
  const r = monthlyReport(month);
  const events = ["joined", "left", "graduated"].flatMap((kind) => r.movement[kind].list);
  // Long lists are cut here; the payments page has all of them, page by page.
  const LIST_MAX = 50;
  const more = (count, status) =>
    count > LIST_MAX && (
      <p className="mt-2 text-sm text-muted">
        {t("reports.showingFirst", { shown: LIST_MAX, count })}{" "}
        <Link href={`/admin/payments?month=${month}&status=${status}`} className="font-medium text-primary hover:underline">
          {t("reports.openAll")}
        </Link>
      </p>
    );

  return (
    <div className="space-y-4">
      <PageHeader
        title={t("reports.titleMonth", { month })}
        action={
          <a
            href={`/super-admin/reports/export?month=${month}`}
            download
            className="inline-flex items-center gap-1.5 rounded-lg border border-success/40 bg-success-soft px-3 py-2 text-sm font-medium text-success hover:opacity-90"
          >
            <Icon name="download" className="h-4 w-4" />
            {t("export.excel")}
          </a>
        }
      />
      <ReportTabs active="money" t={t} />
      <MonthFilter month={month} label={t("payments.month")} submitLabel={t("dashboard.showMonth")} />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {["joined", "left", "graduated"].map((kind) => (
          <StatCard key={kind} tone={EVENT_TONE[kind]} label={t(`reports.${kind}`)} value={r.movement[kind].students} />
        ))}
        <StatCard tone="secondary" label={t("reports.collected")} value={formatMoney(r.collected)} />
        <StatCard tone="danger" label={t("reports.totalDebt")} value={formatMoney(r.totalDebt)} />
      </div>

      <Card tone="primary" title={t("reports.movement")}>
        {events.length === 0 ? (
          <p className="text-sm text-muted">{t("reports.noMovement")}</p>
        ) : (
          <ul className="divide-y divide-line">
            {events.map((e, i) => (
              <li key={i} className="flex items-center justify-between gap-3 py-2">
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar user={{ id: e.student_id, full_name: e.full_name, photo_path: e.photo_path }} size="sm" />
                  <div className="min-w-0">
                    <div className="truncate font-medium">{e.full_name}</div>
                    <div className="truncate text-sm text-muted">{e.group_name} · {e.event_date}</div>
                  </div>
                </div>
                <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${EVENT_BADGE[e.event]}`}>
                  {t(`reports.${e.event}`)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card tone="secondary" title={t("reports.income")}>
        {r.paid.length === 0 ? (
          <p className="text-sm text-muted">{t("reports.noPayments")}</p>
        ) : (
          <>
            <ul className="mb-3 grid gap-2 sm:grid-cols-3">
              {Object.entries(r.byMethod).map(([m, amount]) => (
                <li key={m} className="flex justify-between rounded-lg bg-surface px-3 py-2 ring-1 ring-line">
                  <span className="text-muted">{t(`payments.methods.${m}`)}</span>
                  <span className="font-medium">{formatMoney(amount)}</span>
                </li>
              ))}
            </ul>
            <details>
              <summary className="cursor-pointer text-sm font-medium text-secondary">
                {t("reports.paidList", { count: r.paid.length })}
              </summary>
              <ul className="mt-2 divide-y divide-line text-sm">
                {r.paid.slice(0, LIST_MAX).map((p, i) => (
                  <li key={i} className="flex justify-between gap-3 py-2">
                    <span className="min-w-0 truncate">
                      {p.full_name} <span className="text-muted">· {p.group_name} · {p.paid_at} · {t(`payments.methods.${p.method ?? "none"}`)}{p.status === "partial" && ` · ${t("payments.partial")}`}{p.note && ` · ${p.note}`}</span>
                    </span>
                    <span className="shrink-0 font-medium">{formatMoney(p.amount)}</span>
                  </li>
                ))}
              </ul>
              {more(r.paid.length, "paid")}
            </details>
          </>
        )}
        {r.refunds.length > 0 && (
          <div className="mt-3 rounded-lg bg-danger-soft/60 p-3">
            <div className="mb-1 flex justify-between text-sm font-semibold text-danger">
              <span>{t("refunds.reportTitle", { count: r.refunds.length })}</span>
              <span>−{formatMoney(r.refunded)}</span>
            </div>
            <ul className="divide-y divide-line text-sm">
              {r.refunds.map((f, i) => (
                <li key={i} className="flex justify-between gap-3 py-1.5">
                  <span className="min-w-0 truncate">{f.full_name} <span className="text-muted">· {f.group_name} · {f.refunded_on} · {f.reason}</span></span>
                  <span className="shrink-0 font-medium">−{formatMoney(f.amount)}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Card>

      <Card tone="accent" title={t("reports.debtors", { count: r.debtors.length })}>
        {r.debtors.length === 0 ? (
          <p className="text-sm text-muted">{t("dashboard.noDebtors")}</p>
        ) : (
          <ul className="divide-y divide-line">
            {r.debtors.slice(0, LIST_MAX).map((d) => (
              <li key={d.student_id} className="flex items-center justify-between gap-3 py-2">
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar user={{ id: d.student_id, full_name: d.full_name, photo_path: d.photo_path }} size="sm" />
                  <div className="min-w-0">
                    <div className="truncate font-medium">{d.full_name}</div>
                    <div className="truncate text-sm text-muted">{d.groups.join(", ")}{d.phone && ` · ${d.phone}`}</div>
                  </div>
                </div>
                <span className="shrink-0 font-medium text-danger">{formatMoney(d.amount)}</span>
              </li>
            ))}
          </ul>
        )}
        {more(r.debtors.length, "debt")}
        <Link href={`/admin/payments?month=${month}`} className="mt-3 inline-block text-sm font-medium text-primary hover:underline">
          {t("dashboard.allPayments")}
        </Link>
      </Card>
    </div>
  );
}
