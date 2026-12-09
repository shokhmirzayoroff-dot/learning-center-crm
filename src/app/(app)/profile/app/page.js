import { requireUser } from "@/lib/auth";
import { getT } from "@/i18n";
import InstallApp from "@/components/install-app";
import LogoMark from "@/components/logo-mark";
import { SubPageHeader } from "@/components/menu";
import { Card } from "@/components/ui";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("settings.app") };
}

export default async function InstallPage() {
  await requireUser();
  const t = await getT();

  return (
    <div className="mx-auto max-w-xl">
      <SubPageHeader title={t("settings.app")} backHref="/profile" backLabel={t("settings.back")} />
      <Card tone="primary">
        <div className="flex items-start gap-4">
          <LogoMark size="lg" />
          <div className="space-y-3">
            <p className="font-semibold">{t("appName")}</p>
            <InstallApp
              labels={{
                button: t("profile.install.button"),
                installed: t("profile.install.installed"),
                ios: t("profile.install.ios"),
                other: t("profile.install.other"),
              }}
            />
          </div>
        </div>
      </Card>
    </div>
  );
}
