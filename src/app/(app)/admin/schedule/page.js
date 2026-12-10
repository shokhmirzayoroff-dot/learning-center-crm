import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { STAFF_ROLES } from "@/lib/permissions";
import { centerSchedule, conflictIds } from "@/lib/groups";
import { listActiveByRole } from "@/lib/users";
import { todayWeekday } from "@/lib/dates";
import { PageHeader, inputClass } from "@/components/ui";
import GetForm from "@/components/get-form";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("timetable.title") };
}

// The whole center's week: every lesson by weekday, with teacher and room.
// Lessons that share a teacher or a room at the same time are marked red.
export default async function TimetablePage({ searchParams }) {
  await requireUser(STAFF_ROLES);
  const t = await getT();
  const params = await searchParams;
  const all = centerSchedule();
  const conflicts = conflictIds(all);
  const teachers = listActiveByRole("teacher");
  const rooms = [...new Set(all.map((l) => l.room).filter(Boolean))].sort();
  const teacher = Number(params.teacher) || null;
  const room = rooms.includes(params.room) ? params.room : "";
  const lessons = all.filter((l) => (!teacher || l.teacher_id === teacher) && (!room || l.room === room));
  const today = todayWeekday();
  const days = [1, 2, 3, 4, 5, 6, 7].filter((d) => d <= 6 || lessons.some((l) => l.weekday === 7));

  return (
    <div className="space-y-4">
      <PageHeader title={t("timetable.title")} back={{ href: "/admin/groups", label: t("groups.title") }} />

      <GetForm className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
        <select name="teacher" defaultValue={teacher ?? ""} aria-label={t("groups.teacher")} className={inputClass}>
          <option value="">{t("groups.teacher")}: {t("common.all")}</option>
          {teachers.map((x) => (
            <option key={x.id} value={x.id}>{x.full_name}</option>
          ))}
        </select>
        <select name="room" defaultValue={room} aria-label={t("groups.room")} className={inputClass}>
          <option value="">{t("groups.room")}: {t("common.all")}</option>
          {rooms.map((r) => (
            <option key={r} value={r}>{r}</option>
          ))}
        </select>
        <button type="submit" className="rounded-lg border border-line-strong bg-surface px-4 py-2 hover:bg-soft">{t("common.search")}</button>
      </GetForm>

      {conflicts.size > 0 && (
        <p className="rounded-xl bg-danger-soft px-4 py-2 text-sm text-danger">{t("timetable.conflicts", { count: conflicts.size })}</p>
      )}

      <div className="grid gap-3 md:grid-cols-3 lg:grid-cols-6">
        {days.map((d) => {
          const list = lessons.filter((l) => l.weekday === d);
          return (
            <section key={d} className={`min-w-0 rounded-2xl p-2 ring-1 ${d === today ? "bg-primary-soft/60 ring-primary/30" : "bg-surface ring-line"}`}>
              <h2 className={`mb-2 px-1 text-sm font-semibold ${d === today ? "text-primary" : ""}`}>
                {t(`weekdays.${d}`)} <span className="font-normal text-muted">· {list.length}</span>
              </h2>
              {list.length === 0 ? (
                <p className="px-1 pb-1 text-xs text-muted">{t("timetable.free")}</p>
              ) : (
                <ul className="space-y-1.5">
                  {list.map((l) => (
                    <li key={l.id}>
                      <Link
                        href={`/admin/groups/${l.group_id}`}
                        className={`block rounded-xl border-l-4 px-2.5 py-1.5 text-xs hover:opacity-90 ${
                          conflicts.has(l.id) ? "border-danger bg-danger-soft" : "border-secondary bg-soft"
                        }`}
                      >
                        <div className="font-semibold">{l.start_time}–{l.end_time}</div>
                        <div className="truncate font-medium">{l.group_name}</div>
                        <div className="truncate text-muted">
                          {l.teacher ?? t("groups.noTeacher")}{l.room && ` · ${l.room}`} · {l.student_count}
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
