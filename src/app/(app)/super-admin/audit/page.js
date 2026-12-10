import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { AUDIT_GROUPS, auditActors, listAudit } from "@/lib/audit";
import { isValidDate, localDateTime } from "@/lib/dates";
import { formatMoney, toId, cut } from "@/lib/format";
import { paginate } from "@/lib/paging";
import Pager, { pagerLabels } from "@/components/pager";
import { PageHeader, inputClass } from "@/components/ui";
import GetForm from "@/components/get-form";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("audit.title") };
}

const GROUP_STYLE = {
  users: "bg-primary-soft text-primary",
  groups: "bg-secondary-soft text-secondary",
  payments: "bg-success-soft text-success",
  teaching: "bg-accent-soft text-accent",
  other: "bg-soft text-muted",
};
const groupOf = (action) => Object.keys(AUDIT_GROUPS).find((g) => AUDIT_GROUPS[g].includes(action)) ?? "other";

// Short text of the saved details, e.g. "2026-12 · 500 000 · paid".
function detailText(t, d) {
  const parts = [];
  if (d.group) parts.push(d.group);
  if (d.from && d.to) parts.push(`${d.from} → ${d.to}`);
  if (d.month) parts.push(d.month);
  if (d.date) parts.push(d.date);
  if (d.status) parts.push(t(`payments.${d.status}`) ?? d.status);
  if (d.amount != null) parts.push(formatMoney(d.amount));
  if (d.score != null) parts.push(t("audit.score", { score: d.score }));
  if (d.points != null) parts.push(d.points > 0 ? `+${d.points}` : String(d.points));
  if (d.fee != null) parts.push(d.oldFee != null ? `${formatMoney(d.oldFee)} → ${formatMoney(d.fee)}` : formatMoney(d.fee));
  if (d.count != null) parts.push(t("audit.count", { count: d.count }));
  if (d.absent != null) parts.push(t("audit.absent", { count: d.absent }));
  for (const key of ["title", "topic", "text", "reason", "username"]) if (d[key]) parts.push(d[key]);
  if (d.role) parts.push(t(`roles.${d.role}`));
  if (d.password) parts.push(t("audit.passwordChanged"));
  return parts.join(" · ");
}

// Who did what and when (super admin only).
export default async function AuditPage({ searchParams }) {
  await requireUser(["super_admin"]);
  const t = await getT();
  const params = await searchParams;
  const filters = {
    actorId: toId(params.actor),
    group: AUDIT_GROUPS[params.group] ? params.group : "",
    from: isValidDate(params.from) ? params.from : "",
    to: isValidDate(params.to) ? params.to : "",
    q: cut(String(params.q ?? "").trim(), 100),
  };
  const paging = paginate(listAudit(filters), params.page, 50);
  const actors = auditActors();
  const keep = { actor: params.actor ?? "", group: filters.group, from: filters.from, to: filters.to, q: filters.q };

  return (
    <div className="space-y-4">
      <PageHeader title={t("audit.title")} back={{ href: "/profile", label: t("nav.profile") }} />
      <p className="-mt-2 text-sm text-muted">{t("audit.intro")}</p>

      <GetForm className="grid gap-2 rounded-xl bg-primary-soft/60 p-3 ring-1 ring-primary/20 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_auto_auto_1fr_auto]">
        <select name="actor" defaultValue={params.actor ?? ""} aria-label={t("audit.who")} className={inputClass}>
          <option value="">{t("audit.who")}: {t("common.all")}</option>
          {actors.map((a) => (
            <option key={a.id} value={a.id}>{a.name} ({t(`roles.${a.role}`)})</option>
          ))}
        </select>
        <select name="group" defaultValue={filters.group} aria-label={t("audit.what")} className={inputClass}>
          <option value="">{t("audit.what")}: {t("common.all")}</option>
          {Object.keys(AUDIT_GROUPS).map((g) => (
            <option key={g} value={g}>{t(`audit.groups.${g}`)}</option>
          ))}
        </select>
        <input type="date" name="from" defaultValue={filters.from} aria-label={t("audit.from")} className={inputClass} />
        <input type="date" name="to" defaultValue={filters.to} aria-label={t("audit.to")} className={inputClass} />
        <input name="q" defaultValue={filters.q} placeholder={t("audit.search")} aria-label={t("common.search")} className={inputClass} />
        <button type="submit" className="rounded-lg border border-line-strong bg-surface px-4 py-2 hover:bg-soft">{t("common.search")}</button>
      </GetForm>

      {paging.total === 0 ? (
        <p className="rounded-2xl bg-surface px-4 py-3 text-sm text-muted ring-1 ring-line">{t("audit.empty")}</p>
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-2xl bg-surface ring-1 ring-line">
          {paging.items.map((r) => {
            const group = groupOf(r.action);
            const details = detailText(t, r.details);
            return (
              <li key={r.id} className="grid gap-1 px-4 py-2.5 text-sm sm:grid-cols-[9rem_1fr]">
                <span className="text-xs text-muted sm:pt-0.5">{localDateTime(r.created_at)}</span>
                <span className="min-w-0">
                  <span className="font-medium">{r.actor_name ?? "—"}</span>{" "}
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${GROUP_STYLE[group]}`}>{t(`audit.actions.${r.action}`)}</span>{" "}
                  {r.target_name &&
                    (r.target_type === "user" ? (
                      <Link href={`/admin/users/${r.target_id}`} className="font-medium hover:underline">{r.target_name}</Link>
                    ) : r.target_type === "group" ? (
                      <Link href={`/admin/groups/${r.target_id}`} className="font-medium hover:underline">{r.target_name}</Link>
                    ) : (
                      <span className="font-medium">{r.target_name}</span>
                    ))}
                  {details && <span className="block truncate text-xs text-muted">{details}</span>}
                </span>
              </li>
            );
          })}
        </ul>
      )}
      <Pager paging={paging} params={keep} basePath="/super-admin/audit" labels={pagerLabels(t)} />
    </div>
  );
}
