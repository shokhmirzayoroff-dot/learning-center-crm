import { requireStudentView } from "@/lib/student-view";
import { getT } from "@/i18n";
import { studentGrades } from "@/lib/student";
import { paginate } from "@/lib/paging";
import { Empty, ListCard, StudentSubPage } from "@/components/student-ui";
import Pager, { pagerLabels } from "@/components/pager";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("student.grades") };
}

const average = (list) => Math.round(list.reduce((s, g) => s + g.score, 0) / list.length);

// Average per group, then every grade, newest first.
export default async function StudentGradesPage({ searchParams }) {
  const { student } = await requireStudentView();
  const t = await getT();
  const grades = studentGrades(student.id);
  const paging = paginate(grades, (await searchParams).page);
  const byGroup = [...Map.groupBy(grades, (g) => g.group_name)].map(([name, list]) => ({ name, avg: average(list), count: list.length }));

  return (
    <StudentSubPage title={t("student.grades")} backLabel={t("nav.dashboard")}>
      {grades.length === 0 ? (
        <Empty>{t("teacher.grades.empty")}</Empty>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="rounded-2xl bg-primary p-4 text-on-primary">
              <div className="text-sm opacity-80">{t("home.averageGrade")}</div>
              <div className="mt-1 text-3xl font-bold">{average(grades)}</div>
            </div>
            {byGroup.map((g) => (
              <div key={g.name} className="rounded-2xl bg-primary-soft p-4 ring-1 ring-primary/20">
                <div className="truncate text-sm text-muted">{g.name}</div>
                <div className="mt-1 text-2xl font-semibold text-primary">{g.avg}</div>
                <div className="text-xs text-muted">{t("student.gradesCount", { count: g.count })}</div>
              </div>
            ))}
          </div>
          <ListCard>
            {paging.items.map((g, i) => (
              <li key={i} className="flex items-start justify-between gap-3 px-3 py-2.5 text-sm">
                <div className="min-w-0">
                  <div className="font-medium">{g.homework ?? t("teacher.grades.noHomework")}</div>
                  <div className="text-muted">
                    {g.group_name} · {g.graded_at.slice(0, 10)}{g.comment && ` · ${g.comment}`}
                  </div>
                </div>
                <span className="shrink-0 text-lg font-semibold text-primary">{g.score}</span>
              </li>
            ))}
          </ListCard>
        </>
      )}
      <Pager paging={paging} params={{}} basePath="/student/grades" labels={pagerLabels(t)} />
    </StudentSubPage>
  );
}
