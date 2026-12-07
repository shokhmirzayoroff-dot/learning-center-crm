import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { canManageRole, STAFF_ROLES } from "@/lib/permissions";
import { getUser } from "@/lib/users";
import { toId } from "@/lib/format";
import ActionForm from "@/components/action-form";
import { Card, PageHeader, StatusBadge } from "@/components/ui";
import UserFields from "../user-fields";
import { setUserActive, updateUser } from "../actions";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("users.editTitle") };
}

export default async function EditUserPage({ params, searchParams }) {
  const actor = await requireUser(STAFF_ROLES);
  const t = await getT();
  const user = getUser(toId((await params).id));
  if (!user || !canManageRole(actor.role, user.role)) notFound();

  const justCreated = (await searchParams).created === "1";

  return (
    <div className="max-w-lg space-y-4">
      <PageHeader title={user.full_name} back={{ href: "/admin/users", label: t("users.title") }} />

      {justCreated && (
        <p role="status" className="rounded-lg bg-success-soft px-3 py-2 text-sm text-success">{t("users.created")}</p>
      )}

      <Card>
        <ActionForm action={updateUser} submitLabel={t("common.save")} pendingLabel={t("common.saving")}>
          <input type="hidden" name="id" value={user.id} />
          <UserFields t={t} user={user} />
        </ActionForm>
      </Card>

      <Card title={t("common.status")}>
        <div className="flex items-center justify-between gap-3">
          <StatusBadge active={user.is_active} labels={{ active: t("common.active"), inactive: t("common.inactive") }} />
          <form action={setUserActive}>
            <input type="hidden" name="id" value={user.id} />
            <input type="hidden" name="active" value={user.is_active ? "0" : "1"} />
            <button
              type="submit"
              className={`rounded-lg px-4 py-2 text-sm font-medium ${
                user.is_active ? "border border-danger/40 text-danger hover:bg-danger-soft" : "bg-primary text-on-primary hover:bg-primary-hover"
              }`}
            >
              {user.is_active ? t("common.deactivate") : t("common.activate")}
            </button>
          </form>
        </div>
        {!user.is_active && <p className="mt-2 text-sm text-muted">{t("users.deactivated")}</p>}
      </Card>
    </div>
  );
}
