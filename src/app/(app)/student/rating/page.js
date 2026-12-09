import Link from "next/link";
import { requireStudentView } from "@/lib/student-view";
import { getT } from "@/i18n";
import { currentMonth, pickMonth } from "@/lib/dates";
import { rating } from "@/lib/points";
import { studentGroups } from "@/lib/student";
import { toId } from "@/lib/format";
import MonthFilter from "@/components/month-filter";
import RatingList from "@/components/rating-list";
import { Empty, StudentSubPage } from "@/components/student-ui";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("rating.title") };
}

const CENTER_TOP = 20;

// Points earned this month: in each of my groups, and the center's top 20.
export default async function StudentRatingPage({ searchParams }) {
  const { student } = await requireStudentView();
  const t = await getT();
  const params = await searchParams;
  const month = pickMonth(params.month);
  const { groups } = studentGroups(student.id, currentMonth());
  const groupId = toId(params.group);
  const group = groups.find((g) => g.id === groupId) ?? (params.group === "center" ? null : groups[0]);
  const all = group ? rating(month, group.id) : rating(month);
  const mine = all.find((r) => r.id === student.id);
  const rows = group ? all : all.slice(0, CENTER_TOP);
  const pointsLabel = (count) => t("rewards.pointsValue", { count });
  const tab = (key, label, active) => (
    <Link
      key={key}
      href={`/student/rating?group=${key}${params.month ? `&month=${month}` : ""}`}
      className={`shrink-0 rounded-full px-3 py-1.5 text-sm font-medium ring-1 ${active ? "bg-primary text-on-primary ring-primary" : "bg-surface text-muted ring-line hover:bg-soft"}`}
    >
      {label}
    </Link>
  );

  return (
    <StudentSubPage title={t("rating.title")} backLabel={t("nav.dashboard")}>
      <nav className="-mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        {groups.map((g) => tab(g.id, g.name, group?.id === g.id))}
        {tab("center", t("rating.center"), !group)}
      </nav>
      <MonthFilter month={month} label={t("payments.month")} submitLabel={t("dashboard.showMonth")}>
        <input type="hidden" name="group" value={group ? group.id : "center"} />
      </MonthFilter>
      {mine && (
        <p className="rounded-2xl bg-primary-soft px-4 py-3 text-sm ring-1 ring-primary/20">
          {t("rating.myPlace", { place: mine.place, count: all.length, points: mine.points })}
        </p>
      )}
      {rows.length === 0 ? <Empty>{t("rating.empty")}</Empty> : <RatingList rows={rows} meId={student.id} pointsLabel={pointsLabel} />}
      <p className="text-xs text-muted">{t("rating.hint")}</p>
    </StudentSubPage>
  );
}
