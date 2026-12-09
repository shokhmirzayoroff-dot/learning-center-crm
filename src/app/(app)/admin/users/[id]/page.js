import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { canManageRole, STAFF_ROLES } from "@/lib/permissions";
import { getUser } from "@/lib/users";
import { toId } from "@/lib/format";
import { missingDetails } from "@/lib/validation";
import ActionForm from "@/components/action-form";
import { Card, PageHeader, StatusBadge } from "@/components/ui";
import PhotoForm from "@/components/photo-form";
import StudentCard from "@/components/student-card";
import UserFields from "../user-fields";
import { removeUserPhoto, setUserActive, updateUser, uploadUserPhoto } from "../actions";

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
  const missing = missingDetails(user);

  return (
    <div className={`space-y-4 ${user.role === "student" ? "max-w-4xl" : "max-w-2xl"}`}>
      <PageHeader title={user.full_name} back={{ href: "/admin/users", label: t("users.title") }} />

      {justCreated && (
        <p role="status" className="rounded-lg bg-success-soft px-3 py-2 text-sm text-success">{t("users.created")}</p>
      )}

      {missing.length > 0 && (
        <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">
          {t("users.missingStaff", { list: missing.map((m) => t(`users.missing.${m}`)).join(", ") })}
        </p>
      )}
      {user.role === "student" && <StudentCard t={t} user={user} />}

      <Card title={t("profile.photo")} tone="secondary">
        <PhotoForm t={t} user={user} upload={uploadUserPhoto} remove={removeUserPhoto} hidden={<input type="hidden" name="id" value={user.id} />} />
      </Card>

      <Card title={t("users.editTitle")} tone="primary">
        <ActionForm action={updateUser} submitLabel={t("common.save")} pendingLabel={t("common.saving")}>
          <input type="hidden" name="id" value={user.id} />
          <UserFields t={t} user={user} />
        </ActionForm>
      </Card>

      <Card title={t("common.status")} tone="accent">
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
        {!!user.is_active && user.role === "student" && <p className="mt-2 text-sm text-muted">{t("users.deactivateHint")}</p>}
      </Card>
    </div>
  );
}
