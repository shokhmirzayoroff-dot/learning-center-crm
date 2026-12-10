import { requireStudentView } from "@/lib/student-view";
import { getT } from "@/i18n";
import { currentMonth, localDateTime } from "@/lib/dates";
import { formatMoney } from "@/lib/format";
import { dueDate, isBeforeDue } from "@/lib/payments";
import { studentGroups, studentPayments } from "@/lib/student";
import { claimMonthLabel, studentClaims } from "@/lib/claims";
import { MAX_CLAIM_MONTHS, ONLINE_METHODS } from "@/lib/validation";
import ActionForm from "@/components/action-form";
import { Field, inputClass } from "@/components/ui";
import { sendClaimAction } from "./actions";
import { paginate } from "@/lib/paging";
import { Badge, Empty, ListCard, StudentSubPage } from "@/components/student-ui";
import Pager, { pagerLabels } from "@/components/pager";

// Claim status → badge colour of the shared student Badge.
const CLAIM_BADGE = { pending: "pending", confirmed: "paid", rejected: "debt" };

export async function generateMetadata() {
  const t = await getT();
  return { title: t("student.payments") };
}

// This month per group (paid / partly paid / pending until the due date / debt), then the history.
export default async function StudentPaymentsPage({ searchParams }) {
  const { student, isParent } = await requireStudentView();
  const t = await getT();
  const month = currentMonth();
  const { groups } = studentGroups(student.id, month);
  const unpaid = isBeforeDue(month) ? "pending" : "debt";
  const paging = paginate(studentPayments(student.id), (await searchParams).page);
  const money = (amount) => t("home.money", { amount: formatMoney(amount) });
  const claims = studentClaims(student.id, 10);
  const firstOwed = groups.find((g) => g.owed > 0);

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

      {groups.length > 0 && (
        <section id="pay" className="space-y-2">
          <h2 className="font-semibold">{t("claims.title")}</h2>
          <div className="rounded-2xl bg-gradient-to-br from-primary-soft via-surface to-secondary-soft p-4 ring-1 ring-line">
            <p className="mb-3 text-sm text-muted">{t("claims.intro")}</p>
            <ActionForm draft={`claim-${student.id}`} action={sendClaimAction} submitLabel={t("claims.send")} pendingLabel={t("claims.sending")} resetOnSuccess>
              {isParent && <input type="hidden" name="student_id" value={student.id} />}
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label={t("payments.group")} htmlFor="claim_group">
                  <select id="claim_group" name="group_id" defaultValue={(firstOwed ?? groups[0]).id} className={inputClass}>
                    {groups.map((g) => (
                      <option key={g.id} value={g.id}>{g.name}</option>
                    ))}
                  </select>
                </Field>
                <Field label={t("payments.month")} htmlFor="claim_month">
                  <input id="claim_month" name="month" type="month" defaultValue={month} required className={inputClass} />
                </Field>
                <Field label={t("claims.months")} hint={t("claims.monthsHint")} htmlFor="claim_months">
                  <select id="claim_months" name="months" defaultValue="1" className={inputClass}>
                    {Array.from({ length: MAX_CLAIM_MONTHS }, (_, i) => i + 1).map((n) => (
                      <option key={n} value={n}>{t("claims.monthsCount", { n })}</option>
                    ))}
                  </select>
                </Field>
                <Field label={t("claims.amount")} htmlFor="claim_amount">
                  <input id="claim_amount" name="amount" type="number" min="1" required defaultValue={(firstOwed ?? groups[0]).owed || (firstOwed ?? groups[0]).monthly_fee} className={inputClass} />
                </Field>
                <Field label={t("payments.method")} htmlFor="claim_method">
                  <select id="claim_method" name="method" defaultValue="click" className={inputClass}>
                    {ONLINE_METHODS.map((m) => (
                      <option key={m} value={m}>{t(`payments.methods.${m}`)}</option>
                    ))}
                  </select>
                </Field>
              </div>
              <Field label={t("claims.receipt")} hint={t("claims.receiptHint")} htmlFor="claim_receipt">
                <input id="claim_receipt" name="receipt" type="file" accept="image/jpeg,image/png,image/webp" className="block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-primary-soft file:px-3 file:py-2 file:font-medium file:text-primary" />
              </Field>
              <Field label={t("payments.note")} htmlFor="claim_note">
                <input id="claim_note" name="note" maxLength={200} placeholder={t("claims.notePlaceholder")} className={inputClass} />
              </Field>
            </ActionForm>
          </div>
          {claims.length > 0 && (
            <ListCard>
              {claims.map((c) => (
                <li key={c.id} className="px-3 py-2.5 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span>
                      <span className="font-medium">{formatMoney(c.amount)}</span>{" "}
                      <span className="text-muted">· {c.group_name} · {claimMonthLabel(c)} · {t(`payments.methods.${c.method}`)}</span>
                    </span>
                    <Badge kind={CLAIM_BADGE[c.status]}>{t(`claims.statuses.${c.status}`)}</Badge>
                  </div>
                  <div className="mt-0.5 text-xs text-muted">
                    {localDateTime(c.created_at)}
                    {c.receipt && (
                      <> · <a href={`/receipt/${c.id}`} target="_blank" className="text-primary hover:underline">{t("claims.receipt")}</a></>
                    )}
                  </div>
                  {c.status === "rejected" && c.reason && <div className="mt-1 text-xs text-danger">{t("claims.reasonLine", { reason: c.reason })}</div>}
                </li>
              ))}
            </ListCard>
          )}
        </section>
      )}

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
                  {(p.status === "paid" || p.status === "partial") && (
                    <>
                      {" · "}
                      <a href={`/print/receipt/${p.id}`} target="_blank" className="text-primary hover:underline">{t("receipt.short")}</a>
                    </>
                  )}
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
