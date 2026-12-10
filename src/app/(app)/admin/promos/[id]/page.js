import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { STAFF_ROLES } from "@/lib/permissions";
import { getGroupSchedule, listGroups } from "@/lib/groups";
import { getPromo } from "@/lib/promos";
import { toId } from "@/lib/format";
import ActionForm from "@/components/action-form";
import { Card, PageHeader } from "@/components/ui";
import PromoBanner from "@/components/promo-banner";
import { promoLabels } from "@/components/home-promos";
import PromoFields from "../promo-fields";
import { deletePromoAction, savePromoAction } from "../actions";
import ConfirmButton from "@/components/confirm-button";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("promos.edit") };
}

export default async function EditPromoPage({ params }) {
  await requireUser(STAFF_ROLES);
  const t = await getT();
  const promo = getPromo(toId((await params).id));
  if (!promo) notFound();

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <PageHeader title={t("promos.edit")} back={{ href: "/admin/promos", label: t("promos.title") }} />
      <PromoBanner promo={{ ...promo, schedule: promo.group_id ? getGroupSchedule(promo.group_id) : [] }} labels={promoLabels(t)} />
      <Card tone="primary">
        <ActionForm draft={`promo-${promo.id}`} action={savePromoAction} submitLabel={t("common.save")} pendingLabel={t("common.saving")}>
          <input type="hidden" name="id" value={promo.id} />
          <PromoFields t={t} promo={promo} groups={listGroups()} />
        </ActionForm>
      </Card>
      <form action={deletePromoAction} className="text-right">
        <input type="hidden" name="id" value={promo.id} />
        <ConfirmButton message={t("common.confirmAction")} className="rounded-lg border border-danger/40 px-4 py-2 text-sm font-medium text-danger hover:bg-danger-soft">{t("promos.delete")}</ConfirmButton>
      </form>
    </div>
  );
}
