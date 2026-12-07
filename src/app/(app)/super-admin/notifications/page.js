import { requireUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { listNotifications } from "@/lib/notifications";
import { PageHeader } from "@/components/ui";
import { markAllRead, openNotification } from "./actions";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("notifications.title") };
}

export default async function NotificationsPage() {
  const user = await requireUser(["super_admin"]);
  const t = await getT();
  const notices = listNotifications(user.id);
  const hasUnread = notices.some((n) => !n.read_at);

  return (
    <div>
      <PageHeader
        title={t("notifications.title")}
        action={
          hasUnread && (
            <form action={markAllRead}>
              <button type="submit" className="rounded-lg border border-line-strong px-3 py-1.5 text-sm hover:bg-soft">
                {t("notifications.markAllRead")}
              </button>
            </form>
          )
        }
      />
      {notices.length === 0 ? (
        <p className="text-sm text-muted">{t("notifications.empty")}</p>
      ) : (
        <ul className="divide-y divide-line rounded-xl bg-surface shadow-sm ring-1 ring-line">
          {notices.map((n) => (
            <li key={n.id}>
              <form action={openNotification}>
                <input type="hidden" name="id" value={n.id} />
                <button type="submit" className={`flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-soft ${n.read_at ? "" : "bg-accent-soft/60"}`}>
                  <span aria-hidden="true" className={`h-2 w-2 shrink-0 rounded-full ${n.read_at ? "bg-line-strong" : "bg-accent"}`} />
                  <span className="min-w-0 flex-1">
                    <span className={`block ${n.read_at ? "" : "font-semibold"}`}>{t(`notifications.kinds.${n.kind}`, { month: n.ref })}</span>
                    <span className="block text-sm text-muted">{n.created_at.slice(0, 10)}</span>
                  </span>
                  <span className="text-sm text-primary">{t("notifications.open")} →</span>
                </button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
