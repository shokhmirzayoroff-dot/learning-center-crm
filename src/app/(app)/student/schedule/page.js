import { requireStudentView } from "@/lib/student-view";
import { getT } from "@/i18n";
import { currentMonth, todayWeekday } from "@/lib/dates";
import { studentGroups } from "@/lib/student";
import { Empty, StudentSubPage } from "@/components/student-ui";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("student.schedule") };
}

// The week's lessons, day by day; today is highlighted.
export default async function StudentSchedulePage() {
  const { student } = await requireStudentView();
  const t = await getT();
  const { groups, schedule } = studentGroups(student.id, currentMonth());
  const weekday = todayWeekday();
  const teacherOf = new Map(groups.map((g) => [g.id, g.teacher]));
  const days = [1, 2, 3, 4, 5, 6, 7]
    .map((day) => ({ day, lessons: schedule.filter((s) => s.weekday === day) }))
    .filter((d) => d.lessons.length > 0);

  return (
    <StudentSubPage title={t("student.schedule")} backLabel={t("nav.dashboard")}>
      {days.length === 0 ? (
        <Empty>{t("student.noSchedule")}</Empty>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {days.map(({ day, lessons }) => (
            <section
              key={day}
              className={`rounded-2xl p-4 ring-1 ${day === weekday ? "bg-secondary-soft ring-2 ring-secondary" : "bg-surface ring-line"}`}
            >
              <h2 className="flex items-center justify-between font-semibold">
                {t(`weekdays.${day}`)}
                {day === weekday && <span className="text-xs font-medium text-secondary">{t("home.todayLabel")}</span>}
              </h2>
              <ul className="mt-2 space-y-2">
                {lessons.map((l, i) => (
                  <li key={i} className="flex items-center justify-between gap-3 rounded-xl bg-bg/60 px-3 py-2">
                    <div className="min-w-0">
                      <div className="truncate font-medium">{l.group_name}</div>
                      <div className="truncate text-xs text-muted">{teacherOf.get(l.group_id) ?? "—"}</div>
                    </div>
                    <span className="shrink-0 font-semibold text-secondary">{l.start_time}–{l.end_time}</span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </StudentSubPage>
  );
}
