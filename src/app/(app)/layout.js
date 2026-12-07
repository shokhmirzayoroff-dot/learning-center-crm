import { requireUser } from "@/lib/auth";
import Link from "next/link";
import { getT } from "@/i18n";
import { homeForRole } from "@/lib/auth/roles";
import { STAFF_ROLES } from "@/lib/permissions";
import LanguageSwitcher from "@/components/language-switcher";
import { logout } from "../login/actions";

// Shared header for all signed-in pages.
// Each page still checks its own allowed roles with requireUser([...]).
export default async function AppLayout({ children }) {
  const user = await requireUser();
  const t = await getT();

  return (
    <div className="flex flex-1 flex-col">
      <header className="border-b border-zinc-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
          <Link href={homeForRole(user.role)} className="font-semibold">{t("appName")}</Link>
          <div className="flex items-center gap-3 text-sm">
            <span className="hidden text-zinc-600 sm:inline">
              {user.full_name} · {t(`roles.${user.role}`)}
            </span>
            <LanguageSwitcher />
            <form action={logout}>
              <button
                type="submit"
                className="rounded-lg border border-zinc-300 px-3 py-1.5 hover:bg-zinc-100"
              >
                {t("nav.logout")}
              </button>
            </form>
          </div>
        </div>
        {STAFF_ROLES.includes(user.role) && (
          <nav className="mx-auto flex max-w-5xl gap-1 overflow-x-auto px-4 pb-2 text-sm">
            {[
              [homeForRole(user.role), t("nav.dashboard")],
              ["/admin/users", t("nav.users")],
              ["/admin/groups", t("nav.groups")],
            ].map(([href, label]) => (
              <Link key={href} href={href} className="rounded-lg px-3 py-1.5 text-zinc-700 hover:bg-zinc-100">
                {label}
              </Link>
            ))}
          </nav>
        )}
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 p-4">{children}</main>
    </div>
  );
}
