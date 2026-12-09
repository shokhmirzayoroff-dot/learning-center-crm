import { requireUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { STAFF_ROLES } from "@/lib/permissions";
import { listGroups } from "@/lib/groups";
import ActionForm from "@/components/action-form";
import { Card, PageHeader } from "@/components/ui";
import LeadFields from "../lead-fields";
import { createLeadAction } from "../actions";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("leads.new") };
}

export default async function NewLeadPage() {
  await requireUser(STAFF_ROLES);
  const t = await getT();
  return (
    <div className="max-w-2xl">
      <PageHeader title={t("leads.new")} back={{ href: "/admin/leads", label: t("leads.title") }} />
      <Card tone="accent">
        <ActionForm action={createLeadAction} submitLabel={t("common.create")} pendingLabel={t("common.saving")}>
          <LeadFields t={t} groups={listGroups()} />
        </ActionForm>
      </Card>
    </div>
  );
}
