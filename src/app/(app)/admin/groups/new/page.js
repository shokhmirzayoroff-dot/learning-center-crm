import { requireUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { STAFF_ROLES } from "@/lib/permissions";
import { listActiveByRole } from "@/lib/users";
import ActionForm from "@/components/action-form";
import { Card, PageHeader } from "@/components/ui";
import GroupFields from "../group-fields";
import { createGroup } from "../actions";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("groups.new") };
}

export default async function NewGroupPage() {
  await requireUser(STAFF_ROLES);
  const t = await getT();

  return (
    <div className="max-w-lg">
      <PageHeader title={t("groups.new")} back={{ href: "/admin/groups", label: t("groups.title") }} />
      <Card tone="primary">
        <ActionForm action={createGroup} submitLabel={t("common.create")} pendingLabel={t("common.saving")}>
          <GroupFields t={t} teachers={listActiveByRole("teacher")} />
        </ActionForm>
      </Card>
    </div>
  );
}
