import { requireUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { getUser } from "@/lib/users";
import ActionForm from "@/components/action-form";
import InstallApp from "@/components/install-app";
import PhotoForm from "@/components/photo-form";
import ProfileFields from "@/components/profile-fields";
import { Card, Field, PageHeader, inputClass } from "@/components/ui";
import LanguageSwitcher from "@/components/language-switcher";
import ThemeToggle from "@/components/theme-toggle";
import Icon from "@/components/icons";
import { logout } from "../../login/actions";
import { changeMyPassword, removeMyPhoto, updateMyProfile, uploadMyPhoto } from "./actions";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("profile.title") };
}

export default async function ProfilePage() {
  const session = await requireUser();
  const t = await getT();
  const user = getUser(session.id);

  return (
    <div className="max-w-3xl space-y-4">
      <PageHeader title={t("profile.title")} />

      {/* Phones: language, theme and log out live here (the wide-screen header has them). */}
      <div className="md:hidden">
        <Card title={t("home.appSettings")} tone="primary">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <LanguageSwitcher />
              <ThemeToggle />
            </div>
            <form action={logout}>
              <button type="submit" className="flex items-center gap-1.5 rounded-lg border border-line-strong px-3 py-1.5 text-sm text-danger hover:bg-danger-soft">
                <Icon name="logout" className="h-4 w-4" />
                {t("nav.logout")}
              </button>
            </form>
          </div>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-[1fr_16rem]">
        <Card title={t("profile.photo")} tone="secondary">
          <PhotoForm t={t} user={user} upload={uploadMyPhoto} remove={removeMyPhoto} />
        </Card>

        <Card title={t("profile.account")} tone="accent">
          <dl className="space-y-2 text-sm">
            <div>
              <dt className="text-muted">{t("users.fullName")}</dt>
              <dd className="font-medium">{user.full_name}</dd>
            </div>
            <div>
              <dt className="text-muted">{t("users.username")}</dt>
              <dd className="font-medium">@{user.username}</dd>
            </div>
            <div>
              <dt className="text-muted">{t("users.role")}</dt>
              <dd className="font-medium">{t(`roles.${user.role}`)}</dd>
            </div>
            <div>
              <dt className="text-muted">{t("profile.memberSince")}</dt>
              <dd className="font-medium">{user.created_at.slice(0, 10)}</dd>
            </div>
          </dl>
          <p className="mt-3 text-xs text-muted">{t("profile.adminOnlyHint")}</p>
        </Card>
      </div>

      <Card title={t("profile.personal")} tone="primary">
        <ActionForm action={updateMyProfile} submitLabel={t("common.save")} pendingLabel={t("common.saving")}>
          <ProfileFields t={t} user={user} showParents={user.role === "student" ? "yes" : null} />
        </ActionForm>
      </Card>

      <Card title={t("profile.changePassword")}>
        <ActionForm action={changeMyPassword} submitLabel={t("profile.changePassword")} pendingLabel={t("common.saving")} resetOnSuccess>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t("profile.currentPassword")} htmlFor="current_password">
              <input id="current_password" name="current_password" type="password" required autoComplete="current-password" className={inputClass} />
            </Field>
            <Field label={t("profile.newPassword")} hint={t("users.passwordHint")} htmlFor="new_password">
              <input id="new_password" name="new_password" type="password" required minLength={8} autoComplete="new-password" className={inputClass} />
            </Field>
          </div>
        </ActionForm>
      </Card>

      <Card title={t("profile.install.title")} tone="secondary">
        <InstallApp
          labels={{
            button: t("profile.install.button"),
            installed: t("profile.install.installed"),
            ios: t("profile.install.ios"),
            other: t("profile.install.other"),
          }}
        />
      </Card>
    </div>
  );
}
