import { requireUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { STAFF_ROLES } from "@/lib/permissions";
import { listGroups } from "@/lib/groups";
import { listAnnouncements } from "@/lib/announcements";
import { localDateTime } from "@/lib/dates";
import { ANNOUNCEMENT_MAX } from "@/lib/validation";
import ActionForm from "@/components/action-form";
import Icon from "@/components/icons";
import { Card, Field, PageHeader, inputClass } from "@/components/ui";
import { sendAnnouncementAction } from "./actions";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("announcements.title") };
}

// Write to all students or one group; they get it in notifications and as a push message.
export default async function AnnouncementsPage() {
  await requireUser(STAFF_ROLES);
  const t = await getT();
  const groups = listGroups();
  const sent = listAnnouncements();

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <PageHeader title={t("announcements.title")} />

      <Card tone="accent" title={t("announcements.new")}>
        <ActionForm action={sendAnnouncementAction} submitLabel={t("announcements.send")} pendingLabel={t("announcements.sending")} resetOnSuccess>
          <Field label={t("announcements.to")} htmlFor="group_id">
            <select id="group_id" name="group_id" defaultValue="" className={inputClass}>
              <option value="">{t("announcements.allStudents")}</option>
              {groups.map((g) => (
                <option key={g.id} value={g.id}>{t("announcements.groupOption", { group: g.name, count: g.student_count })}</option>
              ))}
            </select>
          </Field>
          <Field label={t("announcements.text")} hint={t("announcements.hint", { max: ANNOUNCEMENT_MAX })} htmlFor="text">
            <textarea id="text" name="text" required maxLength={ANNOUNCEMENT_MAX} rows={4} placeholder={t("announcements.placeholder")} className={inputClass} />
          </Field>
        </ActionForm>
      </Card>

      <Card tone="primary" title={t("announcements.history")}>
        {sent.length === 0 ? (
          <p className="text-sm text-muted">{t("announcements.empty")}</p>
        ) : (
          <ul className="divide-y divide-line">
            {sent.map((a) => (
              <li key={a.id} className="flex gap-3 py-3">
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
                  <Icon name="megaphone" className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="whitespace-pre-line break-words text-sm">{a.text}</p>
                  <p className="mt-1 text-xs text-muted">
                    {a.group_name ?? t("announcements.allStudents")} · {t("announcements.recipients", { count: a.recipients })} ·{" "}
                    {localDateTime(a.created_at)}{a.author && ` · ${a.author}`}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
