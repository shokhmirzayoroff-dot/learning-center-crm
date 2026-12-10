import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { STAFF_ROLES } from "@/lib/permissions";
import { listGroups } from "@/lib/groups";
import { formatMoney } from "@/lib/format";
import { today } from "@/lib/dates";
import Icon from "@/components/icons";
import { ButtonLink, PageHeader } from "@/components/ui";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("groups.title") };
}

export default async function GroupsPage() {
  await requireUser(STAFF_ROLES);
  const t = await getT();
  const groups = listGroups();
  const now = today();

  return (
    <div>
      <PageHeader title={t("groups.title")} action={
          <div className="flex flex-wrap gap-2">
            <Link href="/admin/schedule" className="inline-flex items-center gap-1.5 rounded-lg border border-secondary/40 bg-secondary-soft px-3 py-2 text-sm font-medium text-secondary hover:opacity-90">
              <Icon name="calendar" className="h-4 w-4" />
              {t("timetable.title")}
            </Link>
            <ButtonLink href="/admin/groups/new">+ {t("groups.new")}</ButtonLink>
          </div>
        } />
      {groups.length === 0 ? (
        <p className="text-sm text-muted">{t("groups.empty")}</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {groups.map((g) => (
            <li key={g.id}>
              <Link href={`/admin/groups/${g.id}`} className="block rounded-xl border-l-4 border-secondary bg-surface p-4 shadow-sm ring-1 ring-line hover:ring-primary">
                <div className="flex items-start justify-between gap-2">
                  <span className="font-medium">{g.name}</span>
                  <span className="rounded-full bg-accent-soft px-2 py-0.5 text-sm font-medium text-accent">{formatMoney(g.monthly_fee)}</span>
                </div>
                <div className="mt-1 text-sm text-muted">
                  {g.teacher ?? t("groups.noTeacher")} · {t("groups.students")}: {g.student_count}{g.capacity ? ` / ${g.capacity}` : ""}
                  {g.room && ` · ${t("groups.roomLabel", { room: g.room })}`}
                </div>
                {(g.start_date || g.end_date) && (
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted">
                    <span>{g.start_date ?? "…"} – {g.end_date ?? "…"}</span>
                    {g.end_date && g.end_date < now && <span className="rounded-full bg-soft px-2 py-0.5 font-medium">{t("groups.finished")}</span>}
                  </div>
                )}
                {g.capacity > 0 && g.student_count >= g.capacity && (
                  <span className="mt-1 inline-block rounded-full bg-danger-soft px-2 py-0.5 text-xs font-medium text-danger">{t("groups.fullBadge")}</span>
                )}
                <div className="mt-2 text-xs text-muted">
                  {g.schedule.length === 0
                    ? t("groups.noSchedule")
                    : g.schedule.map((s) => `${t(`weekdaysShort.${s.weekday}`)} ${s.start_time}–${s.end_time}`).join(", ")}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
