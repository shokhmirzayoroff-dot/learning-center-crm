import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { canManageRole, STAFF_ROLES } from "@/lib/permissions";
import { getUser } from "@/lib/users";
import { groupsToRestore } from "@/lib/groups";
import { toId } from "@/lib/format";
import { missingDetails } from "@/lib/validation";
import ActionForm from "@/components/action-form";
import { Card, PageHeader, StatusBadge } from "@/components/ui";
import PhotoForm from "@/components/photo-form";
import StudentCard from "@/components/student-card";
import ParentCard from "@/components/parent-card";
import UserFields from "../user-fields";
import { removeUserPhoto, setUserActive, updateUser, uploadUserPhoto } from "../actions";
import ConfirmButton from "@/components/confirm-button";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("users.editTitle") };
}

export default async function EditUserPage({ params, searchParams }) {
  const actor = await requireUser(STAFF_ROLES);
  const t = await getT();
  const user = getUser(toId((await params).id));
  if (!user || !canManageRole(actor.role, user.role)) notFound();

  const query = await searchParams;
  const justCreated = query.created === "1";
  const toRestore = !user.is_active && user.role === "student" ? groupsToRestore(user) : [];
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
      {(user.role === "student" || user.role === "parent") && <ParentCard t={t} user={user} />}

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
          <form action={setUserActive} id="active-form">
            <input type="hidden" name="id" value={user.id} />
            <input type="hidden" name="active" value={user.is_active ? "0" : "1"} />
            <ConfirmButton
              message={user.is_active ? t("common.confirmAction") : undefined}
              className={`rounded-lg px-4 py-2 text-sm font-medium ${
                user.is_active ? "border border-danger/40 text-danger hover:bg-danger-soft" : "bg-primary text-on-primary hover:bg-primary-hover"
              }`}
            >
              {user.is_active ? t("common.deactivate") : t("common.activate")}
            </ConfirmButton>
          </form>
        </div>
        {!user.is_active && <p className="mt-2 text-sm text-muted">{t("users.deactivated")}</p>}
        {toRestore.length > 0 && (
          <div className="mt-3 rounded-xl bg-soft p-3 text-sm">
            <label className="flex items-start gap-2 font-medium">
              <input type="checkbox" name="restore_groups" value="1" form="active-form" defaultChecked={toRestore.some((g) => g.ok)} className="mt-0.5 h-4 w-4" />
              {t("users.restoreGroups")}
            </label>
            <ul className="mt-2 space-y-1 pl-6 text-muted">
              {toRestore.map((g) => (
                <li key={g.id}>
                  {g.name}
                  {g.why && <span className="text-danger"> · {t(`users.restoreWhy.${g.why}`)}</span>}
                </li>
              ))}
            </ul>
          </div>
        )}
        {query.restored !== undefined && user.is_active && (
          <p role="status" className="mt-3 rounded-xl bg-success-soft p-3 text-sm text-success">
            {query.restored ? t("users.restoredTo", { groups: query.restored }) : t("users.restoredNone")}
            {query.notRestored ? ` ${t("users.notRestored", { groups: query.notRestored })}` : ""}
          </p>
        )}
        {!!user.is_active && user.role === "student" && <p className="mt-2 text-sm text-muted">{t("users.deactivateHint")}</p>}
      </Card>
    </div>
  );
}
