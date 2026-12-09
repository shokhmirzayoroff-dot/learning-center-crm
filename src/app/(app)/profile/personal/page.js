import { requireUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { getUser } from "@/lib/users";
import { missingDetails } from "@/lib/validation";
import ActionForm from "@/components/action-form";
import ProfileFields from "@/components/profile-fields";
import { SubPageHeader } from "@/components/menu";
import { Card } from "@/components/ui";
import { updateMyProfile } from "../actions";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("profile.personal") };
}

export default async function PersonalPage() {
  const session = await requireUser();
  const t = await getT();
  const user = getUser(session.id);
  const missing = missingDetails(user);

  return (
    <div className="mx-auto max-w-xl">
      <SubPageHeader title={t("profile.personal")} backHref="/profile" backLabel={t("settings.back")} />
      <div className="space-y-4">
        {missing.length > 0 && (
          <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">
            {t("users.missingSelf", { list: missing.map((m) => t(`users.missing.${m}`)).join(", ") })}
          </p>
        )}
        <Card title={t("profile.account")} tone="accent">
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <dt className="text-muted">{t("users.fullName")}</dt>
              <dd className="font-medium">{user.full_name}</dd>
            </div>
            <div>
              <dt className="text-muted">{t("users.username")}</dt>
              <dd className="font-medium">@{user.username}</dd>
            </div>
          </dl>
          <p className="mt-3 text-xs text-muted">{t("profile.adminOnlyHint")}</p>
        </Card>
        <Card title={t("profile.personal")} tone="primary">
          <ActionForm action={updateMyProfile} submitLabel={t("common.save")} pendingLabel={t("common.saving")}>
            <ProfileFields t={t} user={user} role={user.role} showParents={user.role === "student" ? "yes" : null} />
          </ActionForm>
        </Card>
      </div>
    </div>
  );
}
