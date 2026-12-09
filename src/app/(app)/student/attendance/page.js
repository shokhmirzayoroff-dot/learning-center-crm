import { requireStudentView } from "@/lib/student-view";
import { getT } from "@/i18n";
import { studentAttendance } from "@/lib/student";
import { paginate } from "@/lib/paging";
import { Badge, Empty, ListCard, StudentSubPage } from "@/components/student-ui";
import Pager, { pagerLabels } from "@/components/pager";
import StatCard from "@/components/stat-card";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("student.attendance") };
}

// All marked lessons, newest first, with totals.
export default async function StudentAttendancePage({ searchParams }) {
  const { student } = await requireStudentView();
  const t = await getT();
  const { recent, totals } = studentAttendance(student.id, -1);
  const paging = paginate(recent, (await searchParams).page);
  const lessons = recent.length;
  const came = (totals.present ?? 0) + (totals.late ?? 0);

  return (
    <StudentSubPage title={t("student.attendance")} backLabel={t("nav.dashboard")}>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard label={t("home.attendance")} value={lessons ? `${Math.round((came / lessons) * 100)}%` : "—"} />
        <StatCard tone="secondary" label={t("teacher.attendance.present")} value={totals.present ?? 0} />
        <StatCard tone="accent" label={t("teacher.attendance.late")} value={totals.late ?? 0} />
        <StatCard tone="danger" label={t("teacher.attendance.absent")} value={totals.absent ?? 0} />
      </div>
      {lessons === 0 ? (
        <Empty>{t("student.noAttendance")}</Empty>
      ) : (
        <ListCard tone="accent">
          {paging.items.map((a, i) => (
            <li key={i} className="flex items-center justify-between gap-3 px-3 py-2.5 text-sm">
              <span className="min-w-0">
                <span className="block truncate">
                  <span className="font-medium">{a.lesson_date}</span> <span className="text-muted">· {a.group_name}</span>
                </span>
                {a.topic && <span className="block text-xs text-fg">{t("teacher.lesson.topicLabel", { topic: a.topic })}</span>}
                {a.notes && <span className="block whitespace-pre-line text-xs text-muted">{a.notes}</span>}
              </span>
              <Badge kind={a.status}>{t(`teacher.attendance.${a.status}`)}</Badge>
            </li>
          ))}
        </ListCard>
      )}
      <Pager paging={paging} params={{}} basePath="/student/attendance" labels={pagerLabels(t)} />
    </StudentSubPage>
  );
}
