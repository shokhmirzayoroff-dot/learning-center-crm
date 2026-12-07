import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { teacherGroupsWithSchedule } from "@/lib/teacher";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("roles.teacher") };
}

export default async function TeacherPage() {
  const user = await requireUser(["teacher"]);
  const t = await getT();
  const groups = teacherGroupsWithSchedule(user.id);

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold">{t("dashboard.welcome", { name: user.full_name })}</h1>
      <section>
        <h2 className="mb-2 font-medium">{t("dashboard.myGroups")}</h2>
        {groups.length === 0 ? (
          <p className="text-sm text-muted">{t("dashboard.noTeacherGroups")}</p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {groups.map((g) => (
              <li key={g.id}>
                <Link
                  href={`/teacher/groups/${g.id}`}
                  className="block rounded-xl border-l-4 border-secondary bg-surface p-4 shadow-sm ring-1 ring-line hover:ring-primary"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-medium">{g.name}</span>
                    <span className="text-sm font-medium text-primary">{t("teacher.open")} →</span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2 text-xs">
                    <span className="rounded-full bg-accent-soft px-2 py-0.5 text-accent">
                      {t("dashboard.studentsCount", { count: g.student_count })}
                    </span>
                    <span className="rounded-full bg-primary-soft px-2 py-0.5 text-primary">
                      {t("teacher.homeworksCount", { count: g.homework_count })}
                    </span>
                  </div>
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
      </section>
    </div>
  );
}
