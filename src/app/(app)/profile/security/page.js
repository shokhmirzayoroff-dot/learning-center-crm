import { requireUser } from "@/lib/auth";
import { getT } from "@/i18n";
import ActionForm from "@/components/action-form";
import { SubPageHeader } from "@/components/menu";
import { Card, Field, inputClass } from "@/components/ui";
import { changeMyPassword } from "../actions";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("settings.security") };
}

export default async function SecurityPage() {
  await requireUser();
  const t = await getT();

  return (
    <div className="mx-auto max-w-xl">
      <SubPageHeader title={t("settings.security")} backHref="/profile" backLabel={t("settings.back")} />
      <Card title={t("profile.changePassword")} tone="secondary">
        <ActionForm action={changeMyPassword} submitLabel={t("profile.changePassword")} pendingLabel={t("common.saving")} resetOnSuccess>
          <Field label={t("profile.currentPassword")} htmlFor="current_password">
            <input id="current_password" name="current_password" type="password" required autoComplete="current-password" className={inputClass} />
          </Field>
          <Field label={t("profile.newPassword")} hint={t("users.passwordHint")} htmlFor="new_password">
            <input id="new_password" name="new_password" type="password" required minLength={8} autoComplete="new-password" className={inputClass} />
          </Field>
        </ActionForm>
      </Card>
    </div>
  );
}
