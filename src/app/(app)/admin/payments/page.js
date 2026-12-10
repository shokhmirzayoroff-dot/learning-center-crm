import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { STAFF_ROLES } from "@/lib/permissions";
import { listGroups } from "@/lib/groups";
import { dueDate, filteredSheet } from "@/lib/payments";
import { today } from "@/lib/dates";
import { formatMoney } from "@/lib/format";
import { PAYMENT_METHODS } from "@/lib/validation";
import { PageHeader, inputClass } from "@/components/ui";
import ActionForm from "@/components/action-form";
import ConfirmButton from "@/components/confirm-button";
import Avatar from "@/components/avatar";
import Icon from "@/components/icons";
import MonthFilter from "@/components/month-filter";
import StatCard from "@/components/stat-card";
import Pager, { pagerLabels } from "@/components/pager";
import { paginate } from "@/lib/paging";
import { pendingClaimCount } from "@/lib/claims";
import { refundAction, savePaymentAction } from "./actions";

const ROW_TONE = { paid: "border-success", partial: "border-secondary", debt: "border-danger", pending: "border-accent" };
const BADGE = {
  paid: "bg-success-soft text-success",
  partial: "bg-secondary-soft text-secondary",
  debt: "bg-danger-soft text-danger",
  pending: "bg-accent-soft text-accent",
};

export async function generateMetadata() {
  const t = await getT();
  return { title: t("payments.title") };
}

export default async function PaymentsPage({ searchParams }) {
  await requireUser(STAFF_ROLES);
  const t = await getT();
  const params = await searchParams;
  const groups = listGroups();

  const { month, groupId, status, method, q, rows } = filteredSheet(params, groups);
  const claims = pendingClaimCount();
  // Each row carries a form, so pages are shorter than other lists.
  const paging = paginate(rows, params.page, 30);

  const total = (list, key) => list.reduce((sum, r) => sum + r[key], 0);
  const count = (s) => rows.filter((r) => r.status === s).length;

  return (
    <div className="space-y-4">
      <PageHeader
        title={t("payments.title")}
        action={
          <div className="flex flex-wrap gap-2">
          <Link
            href="/admin/payments/claims"
            className="inline-flex items-center gap-1.5 rounded-lg border border-accent/40 bg-accent-soft px-3 py-2 text-sm font-medium text-accent hover:opacity-90"
          >
            <Icon name="inbox" className="h-4 w-4" />
            {t("claims.staffShort")}
            {claims > 0 && <span className="rounded-full bg-accent px-1.5 text-xs font-bold text-on-primary">{claims}</span>}
          </Link>
          <a
            href={`/admin/payments/export?${new URLSearchParams(Object.entries({ month, group: groupId ?? "", status, method, q }).filter(([, v]) => v))}`}
            download
            className="inline-flex items-center gap-1.5 rounded-lg border border-success/40 bg-success-soft px-3 py-2 text-sm font-medium text-success hover:opacity-90"
          >
            <Icon name="download" className="h-4 w-4" />
            {t("export.excel")}
          </a>
          </div>
        }
      />

      <MonthFilter month={month} label={t("payments.month")} submitLabel={t("common.search")}>
        <label className="text-sm">
          <span className="mb-1 block font-medium">{t("common.search")}</span>
          <input name="q" defaultValue={q} placeholder={t("payments.searchStudent")} className={inputClass} />
        </label>
        <label className="text-sm">
          <span className="mb-1 block font-medium">{t("payments.group")}</span>
          <select name="group" defaultValue={groupId ?? ""} className={inputClass}>
            <option value="">{t("payments.allGroups")}</option>
            {groups.map((g) => (
              <option key={g.id} value={g.id}>{g.name}</option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          <span className="mb-1 block font-medium">{t("payments.status")}</span>
          <select name="status" defaultValue={status} className={inputClass}>
            <option value="">{t("common.all")}</option>
            <option value="paid">{t("payments.paid")}</option>
            <option value="partial">{t("payments.partial")}</option>
            <option value="pending">{t("payments.pending")}</option>
            <option value="debt">{t("payments.debt")}</option>
          </select>
        </label>
        <label className="text-sm">
          <span className="mb-1 block font-medium">{t("payments.method")}</span>
          <select name="method" defaultValue={method} className={inputClass}>
            <option value="">{t("common.all")}</option>
            {PAYMENT_METHODS.map((m) => (
              <option key={m} value={m}>{t(`payments.methods.${m}`)}</option>
            ))}
          </select>
        </label>
      </MonthFilter>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard tone="secondary" label={t("payments.collected")} value={formatMoney(total(rows, "paid_amount") - total(rows, "refunded"))} />
        <StatCard tone="danger" label={t("payments.debtAmount")} value={formatMoney(total(rows.filter((r) => r.is_debt), "owed"))} />
        <StatCard tone="accent" label={t("payments.pendingAmount", { date: dueDate(month) })} value={formatMoney(total(rows.filter((r) => !r.is_debt), "owed"))} />
        <StatCard label={t("payments.counts")} value={`${count("paid")} / ${count("partial")} / ${count("pending")} / ${count("debt")}`} />
      </div>

      {rows.length === 0 ? (
        <p className="text-sm text-muted">{t("payments.empty")}</p>
      ) : (
        <ul className="space-y-3">
          {paging.items.map((r) => (
            // Key includes the month, so the form starts fresh when the filter changes.
            <li
              key={`${r.student_id}-${r.group_id}-${month}`}
              className={`rounded-xl border-l-4 bg-surface p-3 shadow-sm ring-1 ring-line ${r.is_debt ? ROW_TONE.debt : ROW_TONE[r.status]}`}
            >
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar user={{ id: r.student_id, full_name: r.full_name, photo_path: r.photo_path }} size="sm" />
                  <div className="min-w-0">
                    <div className="truncate font-medium">{r.full_name}</div>
                    <div className="truncate text-sm text-muted">
                      {r.group_name}{r.phone && ` · ${r.phone}`}
                      {r.discount > 0 && <span className="text-secondary"> · {t("groups.discountBadge", { amount: formatMoney(r.discount) })}</span>}
                    </div>
                  </div>
                </div>
                <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${BADGE[r.status]}`}>
                  {r.status === "partial"
                    ? t("payments.partialLine", { paid: formatMoney(r.paid_amount), left: formatMoney(r.owed) })
                    : r.payment_id || r.status === "paid" ? t(`payments.${r.status}`) : r.status === "pending" ? t("payments.pendingUntil", { date: dueDate(month) }) : t("payments.overdue")}
                  {r.status === "partial" && r.is_debt ? ` · ${t("payments.overdue")}` : ""}
                  {r.status === "paid" && r.paid_at && ` · ${r.paid_at}`}
                  {r.status === "paid" && r.method && ` · ${t(`payments.methods.${r.method}`)}`}
                  {r.refunded > 0 && ` · ${t("refunds.badge", { amount: formatMoney(r.refunded) })}`}
                </span>
              </div>

              <ActionForm action={savePaymentAction} className="space-y-2">
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-[8rem_10rem_9rem_1fr_auto]">
                  <input type="hidden" name="student_id" value={r.student_id} />
                  <input type="hidden" name="group_id" value={r.group_id} />
                  <input type="hidden" name="month" value={month} />
                  <input name="amount" type="number" min="0" defaultValue={r.amount} required aria-label={t("payments.amount")} title={t("payments.amount")} className={inputClass} />
                  <input name="paid_at" type="date" defaultValue={r.paid_at ?? today()} aria-label={t("payments.paidAt")} title={t("payments.paidAt")} className={inputClass} />
                  <select name="method" defaultValue={r.method ?? "cash"} aria-label={t("payments.method")} title={t("payments.method")} className={inputClass}>
                    {PAYMENT_METHODS.map((m) => (
                      <option key={m} value={m}>{t(`payments.methods.${m}`)}</option>
                    ))}
                  </select>
                  <input name="note" defaultValue={r.note ?? ""} maxLength={200} placeholder={t("payments.notePlaceholder")} aria-label={t("payments.note")} className={inputClass} />
                  <div className="col-span-2 flex gap-2 sm:col-span-1">
                    <button name="status" value="paid" className="rounded-lg bg-success px-3 py-2 text-sm font-medium text-on-primary hover:opacity-90">
                      {t("payments.markPaid")}
                    </button>
                    <button name="status" value="partial" title={t("payments.partialHint")} className="rounded-lg border border-secondary px-3 py-2 text-sm font-medium text-secondary hover:bg-secondary-soft">
                      {t("payments.markPartial")}
                    </button>
                    {/* Turning a saved payment back into a debt asks first; an empty row does not. */}
                    <ConfirmButton
                      name="status"
                      value="debt"
                      message={r.payment_id && (r.status === "paid" || r.status === "partial") ? t("common.confirmAction") : undefined}
                      className="rounded-lg border border-danger px-3 py-2 text-sm font-medium text-danger hover:bg-danger-soft"
                    >
                      {t("payments.markDebt")}
                    </ConfirmButton>
                  </div>
                </div>
              </ActionForm>

              {r.payment_id && (r.status === "paid" || r.status === "partial") && (
                <details className="mt-2 text-sm">
                  <summary className="cursor-pointer select-none text-muted hover:text-fg">{t("refunds.more")}</summary>
                  <div className="mt-2 flex flex-wrap items-start gap-3 rounded-lg bg-soft p-3">
                    <a
                      href={`/print/receipt/${r.payment_id}`}
                      target="_blank"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-primary/40 bg-primary-soft px-3 py-2 font-medium text-primary hover:opacity-90"
                    >
                      <Icon name="report" className="h-4 w-4" />
                      {t("receipt.open")}
                    </a>
                    <ActionForm action={refundAction} className="flex flex-1 flex-wrap items-start gap-2" submitLabel={t("refunds.do")} buttonClassName="rounded-lg border border-danger px-3 py-2 text-sm font-medium text-danger hover:bg-danger-soft disabled:opacity-60">
                      <input type="hidden" name="payment_id" value={r.payment_id} />
                      <input name="amount" type="number" min="1" max={r.paid_amount - r.refunded} required placeholder={t("refunds.amount")} aria-label={t("refunds.amount")} className={`${inputClass} w-32`} />
                      <input name="reason" required maxLength={200} placeholder={t("refunds.reasonPlaceholder")} aria-label={t("refunds.reason")} className={`${inputClass} min-w-0 flex-1 basis-40`} />
                    </ActionForm>
                  </div>
                </details>
              )}
            </li>
          ))}
        </ul>
      )}

      <Pager
        paging={paging}
        params={{ month, group: groupId, status, method, q }}
        basePath="/admin/payments"
        labels={pagerLabels(t)}
      />
    </div>
  );
}
