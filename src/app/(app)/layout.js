import { requireUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { homeForRole } from "@/lib/auth/roles";
import { STAFF_ROLES } from "@/lib/permissions";
import { NOTIFIED_ROLES, ensureMonthlyReportNotice, unreadCount } from "@/lib/notifications";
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
  const isSuper = user.role === "super_admin";
  if (isSuper) ensureMonthlyReportNotice(user.id);
  const hasBell = NOTIFIED_ROLES.includes(user.role);
  const unread = hasBell ? unreadCount(user.id) : 0;

  return (
    <div className="flex flex-1 flex-col">
      <header className="border-b border-line bg-surface pt-[env(safe-area-inset-top)]">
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
            {hasBell && (
              <Link
                href="/notifications"
                title={t("notifications.title")}
                aria-label={`${t("notifications.title")} (${unread})`}
                className="relative rounded-lg border border-line-strong p-1.5 hover:bg-soft"
              >
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0" />
                </svg>
                {unread > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 min-w-5 rounded-full bg-danger px-1 text-center text-xs font-semibold text-on-primary">
                    {unread}
                  </span>
                )}
              </Link>
            )}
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
                  ...(isSuper ? [{ href: "/super-admin/reports", label: t("nav.reports") }] : []),
                ]
              : []),
            { href: "/profile", label: t("nav.profile") },
          ]}
        />
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">{children}</main>
    </div>
  );
}
