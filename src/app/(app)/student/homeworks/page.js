import { requireStudentView } from "@/lib/student-view";
import { getT } from "@/i18n";
import { studentHomeworks } from "@/lib/student";
import { paginate } from "@/lib/paging";
import { Badge, Empty, StudentSubPage } from "@/components/student-ui";
import Pager, { pagerLabels } from "@/components/pager";
import DueBadge from "@/components/due-badge";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("student.homeworks") };
}

// All homework of the student's groups, newest first, with the grade if given.
export default async function StudentHomeworksPage({ searchParams }) {
  const { student } = await requireStudentView();
  const t = await getT();
  const paging = paginate(studentHomeworks(student.id), (await searchParams).page, 20);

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
              {h.file_name && (
                <a
                  href={`/homework-file/${h.id}`}
                  target="_blank"
                  className="mt-2 inline-flex max-w-full items-center gap-1 truncate rounded-lg bg-surface px-2.5 py-1 text-sm font-medium text-primary ring-1 ring-line hover:ring-primary/40"
                >
                  📎 <span className="truncate">{h.file_name}</span>
                </a>
              )}
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
                <span>{h.group_name}</span>
                <DueBadge t={t} due={h.due_date} done={h.score != null} />
              </div>
            </li>
          ))}
        </ul>
      )}
      <Pager paging={paging} params={{}} basePath="/student/homeworks" labels={pagerLabels(t)} />
    </StudentSubPage>
  );
}
