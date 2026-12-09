import { requireUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { manageableRoles, STAFF_ROLES } from "@/lib/permissions";
import ActionForm from "@/components/action-form";
import { Card, PageHeader } from "@/components/ui";
import UserFields from "../user-fields";
import { createUser } from "../actions";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("users.new") };
}

export default async function NewUserPage({ searchParams }) {
  const actor = await requireUser(STAFF_ROLES);
  const t = await getT();
  const roles = manageableRoles(actor.role);
  // ?role=teacher preselects the role (links from the home screen's first steps).
  const role = (await searchParams).role;

  return (
    <div className="max-w-2xl">
      <PageHeader title={t("users.new")} back={{ href: "/admin/users", label: t("users.title") }} />
      <Card tone="primary">
        <ActionForm action={createUser} submitLabel={t("common.create")} pendingLabel={t("common.saving")}>
          <UserFields t={t} roles={roles} defaultRole={roles.includes(role) ? role : undefined} />
        </ActionForm>
      </Card>
    </div>
  );
}
