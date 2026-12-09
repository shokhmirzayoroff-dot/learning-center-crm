import { isSelfOrParent } from "@/lib/parents";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { STAFF_ROLES } from "@/lib/permissions";
import { getPaymentWithRefunds } from "@/lib/refunds";
import { formatMoney, toId } from "@/lib/format";
import { BRAND } from "@/config/brand";
import PrintButton from "@/components/print-button";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("receipt.title") };
}

// Printable payment receipt (print or "Save as PDF" from the browser).
// Staff can open any; a student (or parent) only their own.
export default async function ReceiptPage({ params }) {
  const user = await requireUser();
  const t = await getT();
  const p = getPaymentWithRefunds(toId((await params).id));
  if (!p || (p.status !== "paid" && p.status !== "partial")) notFound();
  if (!STAFF_ROLES.includes(user.role) && !isSelfOrParent(user, p.student_id)) notFound();

  const number = String(p.id).padStart(6, "0");
  const rows = [
    [t("receipt.student"), p.full_name],
    [t("payments.group"), p.group_name],
    [t("receipt.forMonth"), p.month],
    [t("payments.paidAt"), p.paid_at ?? "—"],
    [t("payments.method"), t(`payments.methods.${p.method ?? "none"}`)],
    [t("payments.status"), t(`payments.${p.status}`)],
    ...(p.note ? [[t("payments.note"), p.note]] : []),
  ];

  return (
    <div className="theme-light min-h-full bg-bg px-4 py-8 text-fg print:bg-surface print:p-0">
      <div className="mx-auto max-w-md">
        <div className="mb-4 flex justify-end gap-2 print:hidden">
          <PrintButton label={t("receipt.print")} />
        </div>
        <article className="rounded-2xl bg-surface p-6 shadow-sm ring-1 ring-line print:shadow-none print:ring-0">
          <header className="flex items-center justify-between gap-3 border-b border-dashed border-line-strong pb-4">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-lg font-bold text-on-primary">{BRAND.mark}</span>
              <div>
                <div className="font-semibold">{BRAND.fullName}</div>
                <div className="text-sm text-muted">{t("receipt.title")}</div>
              </div>
            </div>
            <div className="text-right text-sm">
              <div className="text-muted">№</div>
              <div className="font-mono font-semibold">{number}</div>
            </div>
          </header>

          <dl className="divide-y divide-line py-2 text-sm">
            {rows.map(([label, value]) => (
              <div key={label} className="flex justify-between gap-4 py-2">
                <dt className="text-muted">{label}</dt>
                <dd className="text-right font-medium">{value}</dd>
              </div>
            ))}
          </dl>

          <div className="flex items-baseline justify-between border-t border-dashed border-line-strong pt-4">
            <span className="font-semibold">{t("receipt.amount")}</span>
            <span className="text-2xl font-bold">{t("home.money", { amount: formatMoney(p.amount) })}</span>
          </div>
          {p.refunded > 0 && (
            <div className="mt-2 space-y-1 text-sm">
              {p.refunds.map((r) => (
                <div key={r.id} className="flex justify-between gap-3 text-danger">
                  <span>{t("refunds.title")} · {r.refunded_on} · {r.reason}</span>
                  <span className="shrink-0">−{formatMoney(r.amount)}</span>
                </div>
              ))}
              <div className="flex justify-between font-semibold">
                <span>{t("receipt.net")}</span>
                <span>{t("home.money", { amount: formatMoney(p.amount - p.refunded) })}</span>
              </div>
            </div>
          )}

          <div className="mt-10 grid grid-cols-2 gap-6 text-sm text-muted">
            <div className="border-t border-line-strong pt-1">{t("receipt.signCenter")}</div>
            <div className="border-t border-line-strong pt-1">{t("receipt.signPayer")}</div>
          </div>
        </article>
      </div>
    </div>
  );
}
