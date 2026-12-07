import { requireUser } from "@/lib/auth";
import { ROLE_LABEL } from "@/lib/auth/roles";
import { logout } from "../login/actions";

// Shared header for all signed-in pages.
// Each page still checks its own allowed roles with requireUser([...]).
export default async function AppLayout({ children }) {
  const user = await requireUser();

  return (
    <div className="flex flex-1 flex-col">
      <header className="border-b border-zinc-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
          <span className="font-semibold">Learning Center CRM</span>
          <div className="flex items-center gap-3 text-sm">
            <span className="hidden text-zinc-600 sm:inline">
              {user.full_name} · {ROLE_LABEL[user.role]}
            </span>
            <form action={logout}>
              <button
                type="submit"
                className="rounded-lg border border-zinc-300 px-3 py-1.5 hover:bg-zinc-100"
              >
                Log out
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 p-4">{children}</main>
    </div>
  );
}
