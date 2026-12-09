import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { teacherGroupsWithSchedule } from "@/lib/teacher";
import { todayWeekday } from "@/lib/dates";
import { HeroCard, SectionTitle } from "@/components/home";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("roles.teacher") };
}

export default async function TeacherPage() {
  const user = await requireUser(["teacher"]);
  const t = await getT();
  const groups = teacherGroupsWithSchedule(user.id);
  const weekday = todayWeekday();
  const todayLessons = groups
    .flatMap((g) => g.schedule.filter((s) => s.weekday === weekday).map((s) => ({ ...s, id: g.id, name: g.name })))
    .sort((a, b) => a.start_time.localeCompare(b.start_time));

  return (
    <div className="space-y-7">
      <HeroCard>
        <div className="text-sm text-white/75">{t("dashboard.welcome", { name: user.full_name })}</div>
        <div className="mt-1 text-2xl font-bold sm:text-3xl">{t("home.lessonsToday", { count: todayLessons.length })}</div>
        {todayLessons.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-2">
            {todayLessons.map((l, i) => (
              <li key={i}>
                <Link href={`/teacher/groups/${l.id}/attendance`} className="block rounded-2xl bg-white/12 px-3.5 py-2 ring-1 ring-white/25 hover:bg-white/20">
                  <div className="text-xs text-white/70">{l.start_time}–{l.end_time}</div>
                  <div className="font-semibold">{l.name}</div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </HeroCard>
      <section className="space-y-3">
        <SectionTitle title={t("dashboard.myGroups")} />
        {groups.length === 0 ? (
          <p className="text-sm text-muted">{t("dashboard.noTeacherGroups")}</p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {groups.map((g) => (
              <li key={g.id}>
                <Link
                  href={`/teacher/groups/${g.id}`}
                  className="block rounded-2xl border-l-4 border-secondary bg-surface p-4 shadow-sm ring-1 ring-line transition hover:ring-primary active:scale-[0.99]"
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
