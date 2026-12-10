import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { manageableRoles, STAFF_ROLES } from "@/lib/permissions";
import { listUsers } from "@/lib/users";
import { missingDetails } from "@/lib/validation";
import { ButtonLink, PageHeader, StatusBadge, inputClass } from "@/components/ui";
import Avatar from "@/components/avatar";
import Pager, { pagerLabels } from "@/components/pager";
import { paginate } from "@/lib/paging";
import GetForm from "@/components/get-form";

const ROLE_BADGE = {
  admin: "bg-primary-soft text-primary",
  teacher: "bg-secondary-soft text-secondary",
  student: "bg-accent-soft text-accent",
};

export async function generateMetadata() {
  const t = await getT();
  return { title: t("users.title") };
}

export default async function UsersPage({ searchParams }) {
  const actor = await requireUser(STAFF_ROLES);
  const t = await getT();
  const roles = manageableRoles(actor.role);

  const params = await searchParams;
  const q = String(params.q ?? "").trim();
  const role = roles.includes(params.role) ? params.role : "";
  const status = ["active", "inactive", "incomplete"].includes(params.status) ? params.status : "";
  const paging = paginate(listUsers({ roles, q, role, status }), params.page);
  const users = paging.items;
  const statusLabels = { active: t("common.active"), inactive: t("common.inactive") };

  return (
    <div>
      <PageHeader
        title={t("users.title")}
        action={
          <div className="flex gap-2">
            <Link href="/admin/users/import" className="rounded-lg border border-success/40 bg-success-soft px-3 py-2 text-sm font-medium text-success hover:opacity-90">
              {t("import.button")}
            </Link>
            <ButtonLink href="/admin/users/new">+ {t("users.new")}</ButtonLink>
          </div>
        }
      />

      {/* Plain GET form: filters live in the URL, so they survive reloads and can be shared. */}
      <GetForm className="mb-4 grid gap-2 rounded-xl bg-primary-soft/60 p-3 ring-1 ring-primary/20 sm:grid-cols-[1fr_auto_auto_auto]">
        <input name="q" defaultValue={q} placeholder={t("users.searchPlaceholder")} aria-label={t("common.search")} className={inputClass} />
        <select name="role" defaultValue={role} aria-label={t("users.role")} className={inputClass}>
          <option value="">{t("users.role")}: {t("common.all")}</option>
          {roles.map((r) => (
            <option key={r} value={r}>{t(`roles.${r}`)}</option>
          ))}
        </select>
        <select name="status" defaultValue={status} aria-label={t("common.status")} className={inputClass}>
          <option value="">{t("common.status")}: {t("common.all")}</option>
          <option value="active">{t("common.active")}</option>
          <option value="inactive">{t("common.inactive")}</option>
          <option value="incomplete">{t("users.incomplete")}</option>
        </select>
        <button type="submit" className="rounded-lg border border-line-strong bg-surface px-4 py-2 hover:bg-soft">
          {t("common.search")}
        </button>
      </GetForm>

      {paging.total === 0 ? (
        <p className="text-sm text-muted">{t("users.empty")}</p>
      ) : (
        <ul className="divide-y divide-line rounded-xl bg-surface shadow-sm ring-1 ring-line">
          {users.map((u) => (
            <li key={u.id}>
              <Link href={`/admin/users/${u.id}`} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-soft">
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar user={u} size="sm" />
                  <div className="min-w-0">
                    <div className="truncate font-medium">{u.full_name}</div>
                    <div className="truncate text-sm text-muted">
                      @{u.username}{u.phone && ` · ${u.phone}`}
                    </div>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2 text-sm">
                  {!!u.is_active && missingDetails(u).length > 0 && (
                    <span className="hidden rounded-full bg-danger-soft px-2 py-0.5 text-xs font-medium text-danger sm:inline">{t("users.incomplete")}</span>
                  )}
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${ROLE_BADGE[u.role]}`}>{t(`roles.${u.role}`)}</span>
                  <StatusBadge active={u.is_active} labels={statusLabels} />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <Pager paging={paging} params={{ q, role, status }} basePath="/admin/users" labels={pagerLabels(t)} />
    </div>
  );
}
