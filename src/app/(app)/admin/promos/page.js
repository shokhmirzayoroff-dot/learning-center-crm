import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { STAFF_ROLES } from "@/lib/permissions";
import { listGroups, getGroupSchedule } from "@/lib/groups";
import { listPromos } from "@/lib/promos";
import { today } from "@/lib/dates";
import ActionForm from "@/components/action-form";
import { Card, PageHeader } from "@/components/ui";
import PromoBanner from "@/components/promo-banner";
import PromoTabs from "@/components/promo-tabs";
import { promoLabels } from "@/components/home-promos";
import PromoFields from "./promo-fields";
import { savePromoAction } from "./actions";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("promos.title") };
}

// Home banners: what students and parents see at the top of their home screen.
export default async function PromosPage({ searchParams }) {
  await requireUser(STAFF_ROLES);
  const t = await getT();
  const created = (await searchParams).created === "1";
  const promos = listPromos();
  const groups = listGroups();
  const labels = promoLabels(t);
  const now = today();
  const state = (p) =>
    !p.is_active ? "off" : p.ends_on && p.ends_on < now ? "ended" : p.starts_on && p.starts_on > now ? "scheduled" : "live";
  const STATE_STYLE = { live: "bg-success-soft text-success", scheduled: "bg-accent-soft text-accent", ended: "bg-soft text-muted", off: "bg-soft text-muted" };

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <PageHeader title={t("promos.pageTitle")} />
      <PromoTabs active="promos" t={t} />
      <p className="text-sm text-muted">{t("promos.intro")}</p>
      {created && <p role="status" className="rounded-xl bg-success-soft px-4 py-3 text-sm text-success">{t("promos.created")}</p>}

      {promos.length > 0 && (
        <ul className="space-y-4">
          {promos.map((p) => (
            <li key={p.id} className="space-y-2">
              <PromoBanner promo={{ ...p, schedule: p.group_id ? getGroupSchedule(p.group_id) : [] }} labels={labels} />
              <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-sm">
                <span className="flex flex-wrap items-center gap-2 text-muted">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${STATE_STYLE[state(p)]}`}>{t(`promos.states.${state(p)}`)}</span>
                  {(p.starts_on || p.ends_on) && <span>{p.starts_on ?? "…"} – {p.ends_on ?? "…"}</span>}
                  {p.kind === "new_group" && <span>{t("promos.interestCount", { count: p.interest_count })}</span>}
                </span>
                <Link href={`/admin/promos/${p.id}`} className="font-medium text-primary hover:underline">{t("common.edit")}</Link>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Card tone="accent" title={t("promos.new")}>
        <ActionForm draft="promo-new" action={savePromoAction} submitLabel={t("promos.create")} pendingLabel={t("common.saving")}>
          <PromoFields t={t} groups={groups} />
        </ActionForm>
      </Card>
    </div>
  );
}
