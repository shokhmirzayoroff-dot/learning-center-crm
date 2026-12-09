import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { NOTIFIED_ROLES, listNotifications } from "@/lib/notifications";
import { noticeText } from "@/lib/notice-text";
import { localDateTime, today, yesterday } from "@/lib/dates";
import Icon from "@/components/icons";
import { markAllRead, openNotification } from "./actions";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("notifications.title") };
}

// Look of each notice kind, and which filter tab it belongs to.
const KINDS = {
  payment_received: { icon: "wallet", box: "bg-success-soft text-success", filter: "payments" },
  payment_partial: { icon: "wallet", box: "bg-accent-soft text-accent", filter: "payments" },
  payment_reminder: { icon: "alert", box: "bg-accent-soft text-accent", filter: "payments" },
  monthly_report: { icon: "report", box: "bg-accent-soft text-accent", filter: "reports" },
  payment_claim: { icon: "wallet", box: "bg-primary-soft text-primary", filter: "payments" },
  claim_rejected: { icon: "alert", box: "bg-danger-soft text-danger", filter: "payments" },
  announcement: { icon: "megaphone", box: "bg-primary-soft text-primary", filter: "news" },
  absent: { icon: "calendar", box: "bg-danger-soft text-danger", filter: "lessons" },
  reward_request: { icon: "gift", box: "bg-secondary-soft text-secondary", filter: "news" },
  reward_given: { icon: "gift", box: "bg-success-soft text-success", filter: "news" },
  reward_rejected: { icon: "gift", box: "bg-danger-soft text-danger", filter: "news" },
  points_bonus: { icon: "star", box: "bg-accent-soft text-accent", filter: "lessons" },
  homework_new: { icon: "book", box: "bg-secondary-soft text-secondary", filter: "lessons" },
};
const FILTERS = ["all", "unread", "news", "lessons", "payments", "reports"];

// Notification centre: filter tabs with counts, notices grouped by day,
// unread ones marked with a colour bar and a "New" label.
export default async function NotificationsPage({ searchParams }) {
  const user = await requireUser(NOTIFIED_ROLES);
  const t = await getT();
  const { f } = await searchParams;
  const filter = FILTERS.includes(f) ? f : "all";
  const all = listNotifications(user.id);
  const matches = (n, key) =>
    key === "all" || (key === "unread" ? !n.read_at : KINDS[n.kind]?.filter === key);
  const notices = all.filter((n) => matches(n, filter)).map((n) => ({ ...n, local: localDateTime(n.created_at) }));
  const hasUnread = all.some((n) => !n.read_at);

  // Only show kind tabs that make sense for this role.
  const tabs = FILTERS.filter((key) => key === "all" || key === "unread" || all.some((n) => matches(n, key)));

  const dayLabel = (d) =>
    d === today() ? t("home.todayLabel") : d === yesterday() ? t("home.yesterdayLabel") : d;
  const days = [];
  for (const n of notices) {
    const label = dayLabel(n.local.slice(0, 10));
    if (days.at(-1)?.label !== label) days.push({ label, items: [] });
    days.at(-1).items.push(n);
  }

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h1 className="text-xl font-semibold">{t("notifications.title")}</h1>
        {hasUnread && (
          <form action={markAllRead}>
            <button
              type="submit"
              title={t("notifications.markAllRead")}
              className="flex items-center gap-1.5 rounded-full bg-primary-soft px-3 py-1.5 text-sm font-medium text-primary hover:opacity-90"
            >
              <Icon name="checkAll" className="h-4 w-4" strokeWidth={2.2} />
              {t("notifications.markAllShort")}
            </button>
          </form>
        )}
      </div>

      <nav className="mb-5 flex gap-1 overflow-x-auto rounded-2xl bg-soft p-1 [scrollbar-width:none]">
        {tabs.map((key) => {
          const count = all.filter((n) => matches(n, key)).length;
          const active = key === filter;
          return (
            <Link
              key={key}
              href={key === "all" ? "/notifications" : `/notifications?f=${key}`}
              aria-current={active ? "page" : undefined}
              className={`flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-2 text-sm font-medium transition ${
                active ? "bg-surface text-fg shadow-sm" : "text-muted hover:text-fg"
              }`}
            >
              {t(`notifications.filters.${key}`)}
              <span className={`rounded-full px-1.5 text-xs ${active ? "bg-primary text-on-primary" : "bg-line text-muted"}`}>{count}</span>
            </Link>
          );
        })}
      </nav>

      {notices.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-3xl bg-surface px-6 py-12 text-center ring-1 ring-line">
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-primary-soft text-primary">
            <Icon name="inbox" className="h-8 w-8" />
          </span>
          <p className="text-sm text-muted">{all.length ? t("notifications.emptyFilter") : t("notifications.empty")}</p>
        </div>
      ) : (
        <div className="space-y-5">
          {days.map((day) => (
            <section key={day.label}>
              <h2 className="mb-2 px-1 text-xs font-semibold uppercase tracking-wider text-muted">{day.label}</h2>
              <ul className="space-y-2">
                {day.items.map((n) => {
                  const look = KINDS[n.kind] ?? { icon: "bell", box: "bg-primary-soft text-primary" };
                  const unread = !n.read_at;
                  return (
                    <li key={n.id}>
                      <form action={openNotification}>
                        <input type="hidden" name="id" value={n.id} />
                        <button
                          type="submit"
                          className={`relative flex w-full items-start gap-3 overflow-hidden rounded-2xl bg-surface p-4 text-left shadow-sm ring-1 transition hover:ring-primary active:scale-[0.99] ${
                            unread ? "ring-primary/30" : "ring-line"
                          }`}
                        >
                          {unread && <span aria-hidden="true" className="absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-primary to-secondary" />}
                          <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${look.box}`}>
                            <Icon name={look.icon} className="h-5 w-5" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center gap-2 text-xs text-muted">
                              {n.local.slice(11, 16)}
                              {unread && (
                                <span className="rounded-full bg-primary px-1.5 py-px text-[10px] font-semibold uppercase text-on-primary">
                                  {t("notifications.newBadge")}
                                </span>
                              )}
                            </span>
                            <span className={`mt-0.5 block ${unread ? "font-semibold" : "text-fg/90"}`}>{noticeText(t, n)}</span>
                          </span>
                          <Icon name="chevronRight" className="mt-3 h-5 w-5 shrink-0 text-muted" />
                        </button>
                      </form>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
