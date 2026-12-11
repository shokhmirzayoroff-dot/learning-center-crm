import { requireUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { homeForRole } from "@/lib/auth/roles";
import { STAFF_ROLES } from "@/lib/permissions";
import { NOTIFIED_ROLES, ensureMonthlyReportNotice, unreadCount } from "@/lib/notifications";
import Link from "next/link";
import Avatar from "@/components/avatar";
import BottomNav from "@/components/bottom-nav";
import Brand from "@/components/brand";
import Icon from "@/components/icons";
import NavLinks from "@/components/nav-links";
import PageTransition from "@/components/page-transition";
import { logout } from "../login/actions";

// Shared frame for all signed-in pages.
// Wide screens: header with menu. Phones: compact top bar + floating bottom tab bar.
// Language and light/dark are chosen on the login page and in Profile → Settings only.
// Each page still checks its own allowed roles with requireUser([...]).
export default async function AppLayout({ children }) {
  const user = await requireUser();
  const t = await getT();
  const home = homeForRole(user.role);
  const isSuper = user.role === "super_admin";
  const isStaff = STAFF_ROLES.includes(user.role);
  if (isSuper) ensureMonthlyReportNotice(user.id);
  const hasBell = NOTIFIED_ROLES.includes(user.role);
  const unread = hasBell ? unreadCount(user.id) : 0;

  const bell = hasBell && (
    <Link
      href="/notifications"
      title={t("notifications.title")}
      aria-label={`${t("notifications.title")} (${unread})`}
      className="relative rounded-lg border border-line-strong p-1.5 hover:bg-soft"
    >
      <Icon name="bell" className="h-5 w-5" strokeWidth={2} />
      {unread > 0 && (
        <span className="absolute -top-1.5 -right-1.5 min-w-5 rounded-full bg-danger px-1 text-center text-xs font-semibold text-on-primary">
          {unread}
        </span>
      )}
    </Link>
  );

  const searchButton = (
    <Link
      href="/search"
      title={t("search.title")}
      aria-label={t("search.title")}
      className="rounded-lg border border-line-strong p-1.5 hover:bg-soft"
    >
      <Icon name="search" className="h-5 w-5" strokeWidth={2} />
    </Link>
  );

  const mobileLinks = isStaff
    ? [
        { href: home, label: t("nav.dashboard"), icon: "home", exact: true },
        { href: "/admin/users", label: t("nav.users"), icon: "users" },
        { href: "/admin/groups", label: t("nav.groups"), icon: "groups" },
        { href: "/admin/payments", label: t("nav.payments"), icon: "wallet" },
        isSuper
          ? { href: "/super-admin/reports", label: t("nav.reports"), icon: "report" }
          : { href: "/profile", label: t("nav.profile"), icon: "user" },
      ]
    : user.role === "student" || user.role === "parent"
      ? [
          { href: home, label: t("nav.dashboard"), icon: "home", exact: true },
          { href: "/student/schedule", label: t("home.quick.schedule"), icon: "calendar" },
          { href: "/student/grades", label: t("home.quick.grades"), icon: "star" },
          { href: "/student/payments", label: t("home.quick.payments"), icon: "wallet" },
          { href: "/profile", label: t("nav.profile"), icon: "user" },
        ]
      : [
          { href: home, label: t("nav.dashboard"), icon: "home", exact: true },
          { href: "/profile", label: t("nav.profile"), icon: "user" },
        ];

  return (
    <div className="flex flex-1 flex-col">
      {/* Wide screens */}
      <header className="hidden border-b border-line bg-surface pt-[env(safe-area-inset-top)] md:block">
        <div className="h-1 bg-gradient-to-r from-primary via-secondary to-accent" />
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
          <Brand href={home} name={t("appName")} />
          <div className="flex shrink-0 items-center gap-2 text-sm">
            <Link href="/profile" title={t("nav.profile")} className="flex items-center gap-2 rounded-full pr-3 hover:bg-soft">
              <Avatar user={user} size="sm" />
              <span className="text-muted">
                {user.full_name} · {t(`roles.${user.role}`)}
              </span>
            </Link>
            {searchButton}
            {bell}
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
            ...(isStaff
              ? [
                  { href: "/admin/users", label: t("nav.users") },
                  { href: "/admin/groups", label: t("nav.groups") },
                  { href: "/admin/payments", label: t("nav.payments") },
                  { href: "/admin/leads", label: t("leads.title") },
                  { href: "/admin/announcements", label: t("announcements.title") },
                  { href: "/admin/promos", label: t("promos.navShort") },
                  isSuper
                    ? { href: "/super-admin/reports", label: t("nav.reports") }
                    : { href: "/admin/insights", label: t("nav.reports") },
                ]
              : []),
            { href: "/notes", label: t("notes.title") },
            { href: "/profile", label: t("nav.profile") },
          ]}
        />
      </header>

      {/* Phones: who is signed in (opens the profile) + search + bell */}
      <header className="sticky top-0 z-30 bg-bg/85 pt-[env(safe-area-inset-top)] backdrop-blur-md md:hidden">
        <div className="flex items-center justify-between gap-3 px-4 py-2.5">
          <Link href="/profile" className="flex min-w-0 items-center gap-2.5">
            <Avatar user={user} size="sm" />
            <span className="min-w-0">
              <span className="block truncate font-semibold leading-tight">{user.full_name}</span>
              <span className="block text-xs text-muted">{t(`roles.${user.role}`)}</span>
            </span>
            <Icon name="chevronRight" className="h-4 w-4 shrink-0 text-muted" />
          </Link>
          <div className="flex shrink-0 items-center gap-2">
            {searchButton}
            {bell}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 p-4 pb-32 md:pb-[max(1rem,env(safe-area-inset-bottom))]">
        <PageTransition>{children}</PageTransition>
      </main>

      <BottomNav links={mobileLinks} label={t("nav.menu")} />
    </div>
  );
}
