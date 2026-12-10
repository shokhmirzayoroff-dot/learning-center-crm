import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { STAFF_ROLES } from "@/lib/permissions";
import { LEAD_STATUSES, leadCounts, listLeads } from "@/lib/leads";
import { today } from "@/lib/dates";
import { paginate } from "@/lib/paging";
import { ButtonLink, PageHeader, inputClass } from "@/components/ui";
import Icon from "@/components/icons";
import Pager, { pagerLabels } from "@/components/pager";
import { LeadBadge } from "./lead-badge";
import GetForm from "@/components/get-form";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("leads.title") };
}

// Leads: status tabs with counts, search, newest activity first.
export default async function LeadsPage({ searchParams }) {
  await requireUser(STAFF_ROLES);
  const t = await getT();
  const params = await searchParams;
  const status = LEAD_STATUSES.includes(params.status) ? params.status : "";
  const q = String(params.q ?? "").trim();
  const counts = leadCounts();
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const paging = paginate(listLeads({ status, q }), params.page);
  const now = today();

  const tab = (key, label, count) => {
    const active = status === key;
    const href = `/admin/leads${key ? `?status=${key}` : ""}`;
    return (
      <Link
        key={key || "all"}
        href={href}
        className={`shrink-0 rounded-full px-3 py-1.5 text-sm font-medium ring-1 ${
          active ? "bg-primary text-on-primary ring-primary" : "bg-surface text-muted ring-line hover:bg-soft"
        }`}
      >
        {label} <span className={active ? "opacity-80" : "text-fg"}>{count}</span>
      </Link>
    );
  };

  return (
    <div className="space-y-4">
      <PageHeader title={t("leads.title")} action={<ButtonLink href="/admin/leads/new">+ {t("leads.new")}</ButtonLink>} />
      <p className="-mt-2 text-sm text-muted">{t("leads.intro")}</p>

      <nav className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {tab("", t("common.all"), total)}
        {LEAD_STATUSES.map((s) => tab(s, t(`leads.statuses.${s}`), counts[s]))}
      </nav>

      <GetForm className="flex gap-2">
        {status && <input type="hidden" name="status" value={status} />}
        <input name="q" defaultValue={q} placeholder={t("leads.searchPlaceholder")} aria-label={t("common.search")} className={inputClass} />
        <button type="submit" className="rounded-lg border border-line-strong bg-surface px-4 py-2 hover:bg-soft">{t("common.search")}</button>
      </GetForm>

      {paging.total === 0 ? (
        <p className="rounded-2xl bg-surface px-4 py-3 text-sm text-muted ring-1 ring-line">{total === 0 ? t("leads.emptyAll") : t("leads.empty")}</p>
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-2xl bg-surface shadow-sm ring-1 ring-line">
          {paging.items.map((l) => (
            <li key={l.id} className="flex items-center gap-3 px-4 py-3 hover:bg-soft">
              <Link href={`/admin/leads/${l.id}`} className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="truncate font-medium">{l.full_name}</span>
                  <LeadBadge status={l.status} t={t} />
                </div>
                <div className="truncate text-sm text-muted">
                  {[l.course, l.source && t(`leads.sources.${l.source}`), l.group_name].filter(Boolean).join(" · ") || l.phone}
                </div>
                {l.trial_date && l.status === "trial" && (
                  <div className={`mt-0.5 text-xs font-medium ${l.trial_date < now ? "text-danger" : "text-secondary"}`}>
                    {t("leads.trialOn", { date: l.trial_date })}
                  </div>
                )}
              </Link>
              <a
                href={`tel:${l.phone.replace(/[^+\d]/g, "")}`}
                title={l.phone}
                aria-label={`${t("leads.call")} ${l.phone}`}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-success-soft text-success hover:opacity-90"
              >
                <Icon name="phone" className="h-4 w-4" />
              </a>
            </li>
          ))}
        </ul>
      )}
      <Pager paging={paging} params={{ status, q }} basePath="/admin/leads" labels={pagerLabels(t)} />
    </div>
  );
}
