import Link from "next/link";
import { childrenOf, parentsOf } from "@/lib/parents";
import ActionForm from "@/components/action-form";
import { Card, StatusBadge } from "@/components/ui";
import { parentPasswordAction } from "@/app/(app)/admin/users/actions";

// On a student's admin page: the parent accounts that see this student, with a
// button that gives a new password. On a parent's page: their children.
export default function ParentCard({ t, user }) {
  if (user.role === "parent") {
    const kids = childrenOf(user.id);
    return (
      <Card title={t("parents.children")} tone="secondary">
        {kids.length === 0 ? (
          <p className="text-sm text-muted">{t("parents.noChildrenAdmin")}</p>
        ) : (
          <ul className="divide-y divide-line text-sm">
            {kids.map((kid) => (
              <li key={kid.id} className="py-2">
                <Link href={`/admin/users/${kid.id}`} className="font-medium text-primary hover:underline">{kid.full_name}</Link>
                <span className="text-muted"> · {kid.username}</span>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-2 text-xs text-muted">{t("parents.linkHint")}</p>
      </Card>
    );
  }

  const parents = parentsOf(user.id);
  return (
    <Card title={t("parents.cabinet")} tone="secondary">
      {parents.length === 0 ? (
        <p className="text-sm text-muted">{t("parents.noAccount")}</p>
      ) : (
        <ul className="space-y-3">
          {parents.map((p) => (
            <li key={p.id} className="rounded-xl bg-surface p-3 ring-1 ring-line">
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <span>
                  <Link href={`/admin/users/${p.id}`} className="font-medium text-primary hover:underline">{p.full_name}</Link>
                  <span className="text-muted"> · {t("parents.login")}: <b className="text-fg">{p.username}</b> · {p.phone}</span>
                </span>
                <StatusBadge active={p.is_active} labels={{ active: t("common.active"), inactive: t("common.inactive") }} />
              </div>
              <div className="mt-2">
                <ActionForm action={parentPasswordAction} confirm={t("common.confirmAction")} submitLabel={t("parents.newPassword")} pendingLabel={t("common.saving")}>
                  <input type="hidden" name="id" value={p.id} />
                </ActionForm>
              </div>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-2 text-xs text-muted">{t("parents.howItWorks")}</p>
    </Card>
  );
}
