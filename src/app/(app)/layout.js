import { requireUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { homeForRole } from "@/lib/auth/roles";
import { STAFF_ROLES } from "@/lib/permissions";
import Link from "next/link";
import Avatar from "@/components/avatar";
import Brand from "@/components/brand";
import LanguageSwitcher from "@/components/language-switcher";
import NavLinks from "@/components/nav-links";
import ThemeToggle from "@/components/theme-toggle";
import { logout } from "../login/actions";

// Shared header for all signed-in pages.
// Each page still checks its own allowed roles with requireUser([...]).
export default async function AppLayout({ children }) {
  const user = await requireUser();
  const t = await getT();
  const home = homeForRole(user.role);

  return (
    <div className="flex flex-1 flex-col">
      <header className="border-b border-line bg-surface">
        <div className="h-1 bg-gradient-to-r from-primary via-secondary to-accent" />
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
          <Brand href={home} name={t("appName")} />
          <div className="flex shrink-0 items-center gap-2 text-sm">
            <Link href="/profile" title={t("nav.profile")} className="flex items-center gap-2 rounded-full pr-1 hover:bg-soft md:pr-3">
              <Avatar user={user} size="sm" />
              <span className="hidden text-muted md:inline">
                {user.full_name} · {t(`roles.${user.role}`)}
              </span>
            </Link>
            <LanguageSwitcher />
            <ThemeToggle />
            <form action={logout}>
              <button type="submit" className="rounded-lg border border-line-strong px-3 py-1.5 hover:bg-soft">
                {t("nav.logout")}
              </button>
            </form>
          </div>
        </div>
        <NavLinks
          links={[
            { href: home, label: t("nav.dashboard"), exact: true },
            ...(STAFF_ROLES.includes(user.role)
              ? [
                  { href: "/admin/users", label: t("nav.users") },
                  { href: "/admin/groups", label: t("nav.groups") },
                  { href: "/admin/payments", label: t("nav.payments") },
                ]
              : []),
            { href: "/profile", label: t("nav.profile") },
          ]}
        />
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 p-4">{children}</main>
    </div>
  );
}
