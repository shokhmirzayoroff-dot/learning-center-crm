import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { teacherGroupsWithSchedule, teacherStats } from "@/lib/teacher";
import { today, todayWeekday } from "@/lib/dates";
import { HeroCard, QuickActions, SectionTitle } from "@/components/home";
import Icon from "@/components/icons";
import StatCard from "@/components/stat-card";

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

  const date = today();
  const monthAgo = new Date(`${date}T00:00:00Z`);
  monthAgo.setUTCDate(monthAgo.getUTCDate() - 30);
  const stats = teacherStats(user.id, date, monthAgo.toISOString().slice(0, 10));
  const lessonsWeek = groups.reduce((sum, g) => sum + g.schedule.length, 0);

  // Quick actions open the group of today's next lesson (or the first group).
  const focus = todayLessons[0]?.id ?? groups[0]?.id;
  const groupPath = focus && `/teacher/groups/${focus}`;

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
                  <div className="mt-1 flex items-center gap-1 text-xs text-white/80">
                    <Icon name={stats.markedToday.has(l.id) ? "checkCircle" : "clock"} className="h-3.5 w-3.5" />
                    {stats.markedToday.has(l.id) ? t("home.marked") : t("home.notMarked")}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </HeroCard>

      {groupPath && (
        <QuickActions
          cols="sm:grid-cols-6"
          items={[
            { href: `${groupPath}/attendance`, label: t("home.markAttendance"), icon: "checkAll", tone: "success" },
            { href: `${groupPath}/homeworks`, label: t("home.newHomework"), icon: "book", tone: "primary" },
            { href: `${groupPath}/grades`, label: t("home.putGrades"), icon: "star", tone: "accent" },
            { href: "/teacher#groups", label: t("home.myGroups"), icon: "groups", tone: "secondary" },
            { href: "/notes", label: t("notes.title"), icon: "compose", tone: "accent" },
            { href: "/search", label: t("common.search"), icon: "search", tone: "muted" },
          ]}
        />
      )}

      <section className="min-w-0 space-y-3">
        <SectionTitle title={t("home.stats")} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatCard label={t("dashboard.students")} value={stats.students} />
          <StatCard tone="secondary" label={t("home.myGroups")} value={groups.length} />
          <StatCard tone="accent" label={t("home.lessonsWeek")} value={lessonsWeek} />
          <StatCard
            tone="primary"
            label={t("home.attendance30")}
            value={stats.attendancePercent === null ? t("common.none") : `${stats.attendancePercent}%`}
          />
        </div>
      </section>

      <section id="groups" className="scroll-mt-20 space-y-3">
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
                    <span className="shrink-0 whitespace-nowrap text-sm font-medium text-primary">{t("teacher.open")} →</span>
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
