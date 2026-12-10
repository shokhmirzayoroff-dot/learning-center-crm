import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { STAFF_ROLES } from "@/lib/permissions";
import { eventSignups, getEvent } from "@/lib/promos";
import { localDateTime } from "@/lib/dates";
import { toId } from "@/lib/format";
import ActionForm from "@/components/action-form";
import { Card, PageHeader } from "@/components/ui";
import EventFields from "../event-fields";
import { deleteEventAction, saveEventAction } from "../../promos/actions";
import ConfirmButton from "@/components/confirm-button";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("events.edit") };
}

export default async function EditEventPage({ params, searchParams }) {
  await requireUser(STAFF_ROLES);
  const t = await getT();
  const event = getEvent(toId((await params).id));
  if (!event) notFound();
  const created = (await searchParams).created === "1";
  const signups = eventSignups(event.id);

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <PageHeader title={event.title} back={{ href: "/admin/events", label: t("events.title") }} />
      {created && <p role="status" className="rounded-xl bg-success-soft px-4 py-3 text-sm text-success">{t("events.created")}</p>}

      <Card tone="secondary" title={t("events.signupsTitle", { count: signups.length, capacity: event.capacity ?? "∞" })}>
        {signups.length === 0 ? (
          <p className="text-sm text-muted">{t("events.noSignups")}</p>
        ) : (
          <ol className="divide-y divide-line text-sm">
            {signups.map((s, i) => (
              <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span className="min-w-0">
                  <span className="mr-2 text-muted tabular-nums">{i + 1}.</span>
                  {s.user_id ? <Link href={`/admin/users/${s.user_id}`} className="font-medium hover:underline">{s.full_name}</Link> : <span className="font-medium">{s.full_name}</span>}
                  {s.phone && <span className="text-muted"> · {s.phone}</span>}
                </span>
                <span className="flex items-center gap-2 text-xs text-muted">
                  <span className={`rounded-full px-2 py-0.5 font-medium ${s.user_id ? "bg-primary-soft text-primary" : "bg-accent-soft text-accent"}`}>
                    {s.user_id ? t(`roles.${s.role}`) : t("events.fromSite")}
                  </span>
                  {s.lead_id && <Link href={`/admin/leads/${s.lead_id}`} className="text-primary hover:underline">{t("events.lead")}</Link>}
                  {localDateTime(s.created_at)}
                </span>
              </li>
            ))}
          </ol>
        )}
      </Card>

      <Card tone="primary" title={t("events.edit")}>
        <ActionForm draft={`event-${event.id}`} action={saveEventAction} submitLabel={t("common.save")} pendingLabel={t("common.saving")}>
          <input type="hidden" name="id" value={event.id} />
          <EventFields t={t} event={event} />
        </ActionForm>
      </Card>
      <form action={deleteEventAction} className="text-right">
        <input type="hidden" name="id" value={event.id} />
        <ConfirmButton message={t("common.confirmAction")} className="rounded-lg border border-danger/40 px-4 py-2 text-sm font-medium text-danger hover:bg-danger-soft">{t("events.delete")}</ConfirmButton>
      </form>
    </div>
  );
}
