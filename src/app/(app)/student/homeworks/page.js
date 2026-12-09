import { requireUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { studentHomeworks } from "@/lib/student";
import { paginate } from "@/lib/paging";
import { Badge, Empty, StudentSubPage } from "@/components/student-ui";
import Pager, { pagerLabels } from "@/components/pager";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("student.homeworks") };
}

// All homework of the student's groups, newest first, with the grade if given.
export default async function StudentHomeworksPage({ searchParams }) {
  const user = await requireUser(["student"]);
  const t = await getT();
  const paging = paginate(studentHomeworks(user.id), (await searchParams).page, 20);

  return (
    <StudentSubPage title={t("student.homeworks")} backLabel={t("nav.dashboard")}>
      {paging.total === 0 ? (
        <Empty>{t("teacher.homeworks.empty")}</Empty>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {paging.items.map((h) => (
            <li key={h.id} className="rounded-2xl border-l-4 border-accent bg-accent-soft/60 p-4 ring-1 ring-line">
              <div className="flex items-start justify-between gap-2">
                <h2 className="font-semibold">{h.title}</h2>
                {h.score != null ? (
                  <Badge kind="paid">{t("student.score", { score: h.score })}</Badge>
                ) : (
                  <Badge>{t("student.notGraded")}</Badge>
                )}
              </div>
              {h.description && <p className="mt-1 whitespace-pre-line text-sm text-muted">{h.description}</p>}
              <div className="mt-2 text-xs text-muted">
                {h.group_name} · {h.due_date ? t("teacher.homeworks.due", { date: h.due_date }) : t("teacher.homeworks.noDue")}
              </div>
            </li>
          ))}
        </ul>
      )}
      <Pager paging={paging} params={{}} basePath="/student/homeworks" labels={pagerLabels(t)} />
    </StudentSubPage>
  );
}
