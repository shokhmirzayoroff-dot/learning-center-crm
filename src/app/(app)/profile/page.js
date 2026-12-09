import { requireUser } from "@/lib/auth";
import { getLocale, getT } from "@/i18n";
import { LOCALES, LOCALE_NAMES, LOCALE_SHORT } from "@/i18n/config";
import { setLocale } from "@/i18n/actions";
import { getTheme } from "@/lib/theme";
import { setTheme } from "@/lib/theme-actions";
import { getUser } from "@/lib/users";
import { BRAND } from "@/config/brand";
import Avatar from "@/components/avatar";
import Icon from "@/components/icons";
import { MenuGroup, MenuRow } from "@/components/menu";
import SheetRow, { SheetOption } from "@/components/sheet-row";
import { logout } from "../../login/actions";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("profile.title") };
}

// Settings hub: who you are on top, then grouped rows that open sub-pages
// or a choice panel (language, appearance), log out at the bottom.
export default async function ProfilePage() {
  const session = await requireUser();
  const t = await getT();
  const user = getUser(session.id);
  const locale = await getLocale();
  const theme = await getTheme();
  const sheet = { closeLabel: t("settings.close") };

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <section className="fade-up relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary-soft via-surface to-secondary-soft p-5 ring-1 ring-line">
        <div aria-hidden="true" className="absolute -right-10 -top-10 h-36 w-36 rounded-full bg-accent/10" />
        <div className="relative flex items-center gap-4">
          <Avatar user={user} size="md" />
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-lg font-semibold">{user.full_name}</h1>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-sm">
              <span className="rounded-full bg-primary px-2.5 py-0.5 text-xs font-semibold text-on-primary">{t(`roles.${user.role}`)}</span>
              <span className="text-muted">@{user.username}</span>
            </div>
          </div>
        </div>
        <div className="relative mt-4 grid grid-cols-2 gap-2 text-sm">
          <div className="rounded-2xl bg-surface/70 px-3 py-2 ring-1 ring-line">
            <div className="text-xs text-muted">{t("users.phone")}</div>
            <div className="truncate font-medium">{user.phone || "—"}</div>
          </div>
          <div className="rounded-2xl bg-surface/70 px-3 py-2 ring-1 ring-line">
            <div className="text-xs text-muted">{t("profile.memberSince")}</div>
            <div className="font-medium">{user.created_at.slice(0, 10)}</div>
          </div>
        </div>
      </section>

      <MenuGroup title={t("settings.profileSection")}>
        <MenuRow href="/profile/personal" icon="user" tone="primary" title={t("profile.personal")} subtitle={t("settings.personalHint")} />
        <MenuRow href="/profile/photo" icon="camera" tone="secondary" title={t("profile.photo")} subtitle={t("settings.photoHint")} />
        <MenuRow href="/profile/security" icon="shield" tone="success" title={t("settings.security")} subtitle={t("settings.securityHint")} />
        <MenuRow href="/notes" icon="compose" tone="accent" title={t("notes.title")} subtitle={t("notes.navHint")} />
      </MenuGroup>

      <MenuGroup title={t("settings.settingsSection")}>
        <SheetRow {...sheet} sheetTitle={t("settings.language")} icon="globe" tone="accent" title={t("settings.language")} subtitle={LOCALE_NAMES[locale]}>
          <form action={setLocale} className="space-y-1">
            {LOCALES.map((l) => (
              <SheetOption key={l} name="locale" value={l} selected={l === locale} badge={LOCALE_SHORT[l]} label={LOCALE_NAMES[l]} />
            ))}
          </form>
        </SheetRow>
        <SheetRow {...sheet} sheetTitle={t("settings.theme")} icon={theme === "dark" ? "moon" : "sun"} tone="primary" title={t("settings.theme")} subtitle={t(`settings.themes.${theme}`)}>
          <form action={setTheme} className="space-y-1">
            {["light", "dark"].map((th) => (
              <SheetOption
                key={th}
                name="theme"
                value={th}
                selected={th === theme}
                badge={<Icon name={th === "dark" ? "moon" : "sun"} className="h-5 w-5" />}
                label={t(`settings.themes.${th}`)}
              />
            ))}
          </form>
        </SheetRow>
        <MenuRow href="/profile/app" icon="download" tone="secondary" title={t("settings.app")} subtitle={t("settings.appHint")} />
        {user.role === "super_admin" && (
          <>
            <MenuRow href="/super-admin/backups" icon="shield" tone="accent" title={t("backups.title")} subtitle={t("backups.hint")} />
            <MenuRow href="/super-admin/audit" icon="report" tone="primary" title={t("audit.title")} subtitle={t("audit.hint")} />
          </>
        )}
      </MenuGroup>

      <form action={logout}>
        <button
          type="submit"
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-danger-soft px-4 py-3.5 font-semibold text-danger transition hover:opacity-90 active:scale-[0.99]"
        >
          <Icon name="logout" className="h-5 w-5" />
          {t("nav.logout")}
        </button>
      </form>

      <p className="pb-2 text-center text-xs text-muted">
        {BRAND.fullName} · {t("settings.version", { version: BRAND.version })}
      </p>
    </div>
  );
}
