import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { STAFF_ROLES } from "@/lib/permissions";
import { listEvents } from "@/lib/promos";
import ActionForm from "@/components/action-form";
import Icon from "@/components/icons";
import { Card, PageHeader } from "@/components/ui";
import PromoTabs from "@/components/promo-tabs";
import EventFields from "./event-fields";
import { saveEventAction } from "../promos/actions";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("events.title") };
}

// Events and free lessons: students and parents see them on their home screen,
// public ones also on the center's website, where visitors can sign up.
export default async function EventsPage({ searchParams }) {
  await requireUser(STAFF_ROLES);
  const t = await getT();
  const show = (await searchParams).show === "past" ? "past" : "upcoming";
  const events = listEvents(show);

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <PageHeader title={t("promos.pageTitle")} />
      <PromoTabs active="events" t={t} />
      <p className="text-sm text-muted">{t("events.intro")}</p>

      <nav className="flex gap-2">
        {["upcoming", "past"].map((key) => (
          <Link
            key={key}
            href={key === "past" ? "/admin/events?show=past" : "/admin/events"}
            className={`rounded-full px-3 py-1.5 text-sm font-medium ring-1 ${key === show ? "bg-primary text-on-primary ring-primary" : "bg-surface text-muted ring-line hover:bg-soft"}`}
          >
            {t(`events.${key}`)}
          </Link>
        ))}
      </nav>

      {events.length === 0 ? (
        <p className="rounded-2xl bg-surface px-4 py-3 text-sm text-muted ring-1 ring-line">{t(`events.empty.${show}`)}</p>
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-2xl bg-surface shadow-sm ring-1 ring-line">
          {events.map((e) => (
            <li key={e.id}>
              <Link href={`/admin/events/${e.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-soft">
                <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${e.kind === "free_lesson" ? "bg-accent-soft text-accent" : "bg-secondary-soft text-secondary"}`}>
                  <Icon name={e.kind === "free_lesson" ? "book" : "spark"} className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{e.title}</span>
                  <span className="block truncate text-sm text-muted">
                    {e.starts_at} · {t(`events.kinds.${e.kind}`)}{e.place && ` · ${e.place}`}
                    {!e.is_active && ` · ${t("promos.states.off")}`}
                  </span>
                </span>
                <span className="rounded-full bg-soft px-2.5 py-0.5 text-sm font-semibold tabular-nums" title={t("events.signups")}>
                  {e.signup_count}{e.capacity ? `/${e.capacity}` : ""}
                </span>
                <Icon name="chevronRight" className="h-4 w-4 shrink-0 text-muted" />
              </Link>
            </li>
          ))}
        </ul>
      )}

      <Card tone="accent" title={t("events.new")}>
        <ActionForm draft="event-new" action={saveEventAction} submitLabel={t("events.create")} pendingLabel={t("common.saving")}>
          <EventFields t={t} />
        </ActionForm>
      </Card>
    </div>
  );
}
