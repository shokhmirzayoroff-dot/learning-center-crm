import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { STAFF_ROLES } from "@/lib/permissions";
import { claimMonthLabel, claimMonths, getClaim, listClaims, monthsOwed, pendingClaimCount } from "@/lib/claims";
import { localDateTime } from "@/lib/dates";
import { formatMoney, toId } from "@/lib/format";
import { paginate } from "@/lib/paging";
import ActionForm from "@/components/action-form";
import Avatar from "@/components/avatar";
import Pager, { pagerLabels } from "@/components/pager";
import { PageHeader, inputClass } from "@/components/ui";
import { confirmClaimAction, rejectClaimAction } from "./actions";

const TABS = ["pending", "confirmed", "rejected"];
const BADGE = { pending: "bg-accent-soft text-accent", confirmed: "bg-success-soft text-success", rejected: "bg-danger-soft text-danger" };

export async function generateMetadata() {
  const t = await getT();
  return { title: t("claims.staffTitle") };
}

// Online payments sent by students: check the picture, then confirm or reject.
export default async function ClaimsPage({ searchParams }) {
  await requireUser(STAFF_ROLES);
  const t = await getT();
  const params = await searchParams;
  const status = TABS.includes(params.status) ? params.status : "pending";
  const pending = pendingClaimCount();
  const paging = paginate(listClaims(status), params.page, 20);
  // Result of the last confirm / reject (the decided claim has left the list).
  const decided = ["confirmed", "rejected"].includes(params.done) ? getClaim(toId(params.id)) : null;
  const doneText = decided
    ? params.done === "confirmed"
      ? t("claims.confirmed", { name: decided.full_name, status: t(`payments.${params.st === "partial" ? "partial" : "paid"}`) })
      : t("claims.rejected", { name: decided.full_name })
    : null;

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <PageHeader title={t("claims.staffTitle")} back={{ href: "/admin/payments", label: t("payments.title") }} />
      <p className="-mt-2 text-sm text-muted">{t("claims.staffIntro")}</p>
      {doneText && (
        <p role="status" className="rounded-2xl bg-success-soft px-4 py-3 text-sm font-medium text-success ring-1 ring-success/30">
          {doneText}
        </p>
      )}

      <nav className="flex gap-2 overflow-x-auto">
        {TABS.map((key) => (
          <Link
            key={key}
            href={`/admin/payments/claims${key === "pending" ? "" : `?status=${key}`}`}
            className={`shrink-0 rounded-full px-3 py-1.5 text-sm font-medium ring-1 ${
              key === status ? "bg-primary text-on-primary ring-primary" : "bg-surface text-muted ring-line hover:bg-soft"
            }`}
          >
            {t(`claims.tabs.${key}`)}{key === "pending" && ` ${pending}`}
          </Link>
        ))}
      </nav>

      {paging.total === 0 ? (
        <p className="rounded-2xl bg-surface px-4 py-3 text-sm text-muted ring-1 ring-line">{t(`claims.empty.${status}`)}</p>
      ) : (
        <ul className="space-y-3">
          {paging.items.map((c) => {
            const owedMonths = monthsOwed(c.student_id, c.group_id, claimMonths(c), c.monthly_fee);
            const already = owedMonths.reduce((sum, m) => sum + m.paid, 0);
            return (
              <li key={c.id} className={`rounded-2xl border-l-4 bg-surface p-4 shadow-sm ring-1 ring-line ${c.status === "pending" ? "border-accent" : c.status === "confirmed" ? "border-success" : "border-danger"}`}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar user={{ id: c.student_id, full_name: c.full_name, photo_path: c.photo_path }} size="sm" />
                    <div className="min-w-0">
                      <Link href={`/admin/users/${c.student_id}`} className="block truncate font-medium hover:underline">{c.full_name}</Link>
                      <div className="truncate text-sm text-muted">{c.group_name} · {claimMonthLabel(c)}{c.phone && ` · ${c.phone}`}</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-lg font-bold">{t("home.money", { amount: formatMoney(c.amount) })}</div>
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${BADGE[c.status]}`}>{t(`claims.statuses.${c.status}`)}</span>
                  </div>
                </div>

                <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_auto]">
                  <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
                    <dt className="text-muted">{t("payments.method")}</dt><dd>{t(`payments.methods.${c.method}`)}</dd>
                    <dt className="text-muted">{t("claims.sentAt")}</dt><dd>{localDateTime(c.created_at)}</dd>
                    <dt className="text-muted">{t("payments.fee")}</dt><dd>{formatMoney(c.monthly_fee)}{c.months > 1 && ` × ${c.months} = ${formatMoney(c.monthly_fee * c.months)}`}</dd>
                    {c.status === "pending" && (
                      <><dt className="text-muted">{t("claims.alreadyPaid")}</dt><dd>{formatMoney(already)}</dd></>
                    )}
                    {c.note && (<><dt className="text-muted">{t("payments.note")}</dt><dd className="break-words">{c.note}</dd></>)}
                    {c.decided_at && (
                      <><dt className="text-muted">{t("claims.decided")}</dt><dd>{localDateTime(c.decided_at)}{c.decided_by_name && ` · ${c.decided_by_name}`}</dd></>
                    )}
                    {c.reason && (<><dt className="text-muted">{t("claims.reason")}</dt><dd className="text-danger">{c.reason}</dd></>)}
                  </dl>
                  {c.receipt ? (
                    <a href={`/receipt/${c.id}`} target="_blank" title={t("claims.openReceipt")} className="block">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={`/receipt/${c.id}`} alt={t("claims.receipt")} className="h-32 w-32 rounded-xl object-cover ring-1 ring-line" />
                    </a>
                  ) : (
                    <div className="flex h-32 w-32 items-center justify-center rounded-xl bg-soft p-2 text-center text-xs text-muted">{t("claims.noReceipt")}</div>
                  )}
                </div>

                {c.status === "pending" && (
                  <div className="mt-3 grid gap-2 sm:grid-cols-[auto_1fr]">
                    <ActionForm action={confirmClaimAction} className="space-y-2" submitLabel={t("claims.confirm")} buttonClassName="w-full rounded-lg bg-success px-4 py-2 text-sm font-medium text-on-primary hover:opacity-90 disabled:opacity-60">
                      <input type="hidden" name="id" value={c.id} />
                    </ActionForm>
                    <ActionForm action={rejectClaimAction} className="flex flex-wrap items-start gap-2" submitLabel={t("claims.reject")} buttonClassName="rounded-lg border border-danger px-4 py-2 text-sm font-medium text-danger hover:bg-danger-soft disabled:opacity-60">
                      <input type="hidden" name="id" value={c.id} />
                      <input name="reason" maxLength={200} placeholder={t("claims.reasonPlaceholder")} aria-label={t("claims.reason")} className={`${inputClass} min-w-0 flex-1 basis-48`} />
                    </ActionForm>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <Pager paging={paging} params={{ status: status === "pending" ? "" : status }} basePath="/admin/payments/claims" labels={pagerLabels(t)} />
    </div>
  );
}
