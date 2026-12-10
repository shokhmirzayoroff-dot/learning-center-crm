import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { STAFF_ROLES } from "@/lib/permissions";
import { pickMonth } from "@/lib/dates";
import { formatMoney } from "@/lib/format";
import { paginate } from "@/lib/paging";
import { attendanceReport, riskList, teacherReport, RISK_SIGNALS } from "@/lib/insights";
import { Card, PageHeader } from "@/components/ui";
import Avatar from "@/components/avatar";
import MonthFilter from "@/components/month-filter";
import Pager, { pagerLabels } from "@/components/pager";
import StatCard from "@/components/stat-card";
import ReportTabs from "@/components/report-tabs";

const TABS = ["attendance", "teachers", "risk"];
const LOW = 70; // attendance below this is marked

export async function generateMetadata() {
  const t = await getT();
  return { title: t("insights.title") };
}

const pct = (v) => (v == null ? "—" : `${v}%`);

// Attendance bar: one hue, red with a "low" label under 70%.
function RateBar({ value, lowLabel }) {
  const low = value != null && value < LOW;
  return (
    <div className="flex items-center gap-2">
      <div className="h-2 flex-1 overflow-hidden rounded-full bg-soft">
        <div className={`h-full rounded-full ${low ? "bg-danger" : "bg-secondary"}`} style={{ width: `${value ?? 0}%` }} />
      </div>
      <span className={`w-20 shrink-0 text-right text-sm font-medium ${low ? "text-danger" : ""}`}>
        {pct(value)}{low && ` · ${lowLabel}`}
      </span>
    </div>
  );
}

// Teaching reports for admins: attendance, teacher results and students who may leave.
export default async function InsightsPage({ searchParams }) {
  const user = await requireUser(STAFF_ROLES);
  const t = await getT();
  const params = await searchParams;
  const tab = TABS.includes(params.tab) ? params.tab : "attendance";
  const month = pickMonth(params.month);
  const link = (key) => `/admin/insights?tab=${key}${params.month ? `&month=${month}` : ""}`;

  return (
    <div className="space-y-4">
      <PageHeader title={t("insights.title")} />
      {user.role === "super_admin" && <ReportTabs active="insights" t={t} />}

      <nav className="flex gap-2 overflow-x-auto">
        {TABS.map((key) => (
          <Link
            key={key}
            href={link(key)}
            className={`shrink-0 rounded-full px-3 py-1.5 text-sm font-medium ring-1 ${
              key === tab ? "bg-primary text-on-primary ring-primary" : "bg-surface text-muted ring-line hover:bg-soft"
            }`}
          >
            {t(`insights.tabs.${key}`)}
          </Link>
        ))}
      </nav>

      {tab !== "risk" && (
        <MonthFilter month={month} label={t("payments.month")} submitLabel={t("dashboard.showMonth")}>
          <input type="hidden" name="tab" value={tab} />
        </MonthFilter>
      )}

      {tab === "attendance" && <AttendanceTab t={t} month={month} />}
      {tab === "teachers" && <TeachersTab t={t} month={month} />}
      {tab === "risk" && <RiskTab t={t} params={params} />}
    </div>
  );
}

function AttendanceTab({ t, month }) {
  const r = attendanceReport(month);
  const low = r.groups.filter((g) => g.rate < LOW).length;
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label={t("insights.centerRate")} value={pct(r.rate)} />
        <StatCard tone="secondary" label={t("insights.lessons")} value={r.lessons} />
        <StatCard tone="danger" label={t("insights.lowGroups")} value={low} />
      </div>
      <div className="grid gap-4 lg:grid-cols-[3fr_2fr] [&>*]:min-w-0">
        <Card tone="secondary" title={t("insights.byGroup")}>
          {r.groups.length === 0 ? (
            <p className="text-sm text-muted">{t("insights.noData")}</p>
          ) : (
            <ul className="space-y-3">
              {r.groups.map((g) => (
                <li key={g.id}>
                  {/* On phones the details go under the name, so the group name is not cut to a few letters. */}
                  <div className="mb-1 flex flex-col text-sm sm:flex-row sm:justify-between sm:gap-2">
                    <Link href={`/admin/groups/${g.id}`} className="truncate font-medium hover:underline">{g.name}</Link>
                    <span className="truncate text-muted sm:shrink-0">
                      {g.teacher ?? "—"} · {t("insights.lessonsCount", { count: g.lessons })} · {t("insights.absences", { count: g.absent })}
                    </span>
                  </div>
                  <RateBar value={g.rate} lowLabel={t("insights.low")} />
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card tone="accent" title={t("insights.mostAbsent")}>
          {r.absentees.length === 0 ? (
            <p className="text-sm text-muted">{t("insights.noAbsentees")}</p>
          ) : (
            <ul className="divide-y divide-line">
              {r.absentees.map((s, i) => (
                <li key={i} className="flex items-center justify-between gap-3 py-2">
                  <Link href={`/admin/users/${s.id}`} className="flex min-w-0 items-center gap-2 hover:underline">
                    <Avatar user={s} size="sm" />
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{s.full_name}</span>
                      <span className="block truncate text-xs text-muted">{s.group_name}</span>
                    </span>
                  </Link>
                  <span className="shrink-0 rounded-full bg-danger-soft px-2 py-0.5 text-xs font-medium text-danger">
                    {t("insights.absences", { count: s.absent })}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}

function TeachersTab({ t, month }) {
  const rows = teacherReport(month);
  if (rows.length === 0) return <p className="text-sm text-muted">{t("insights.noData")}</p>;
  return (
    <Card tone="primary" title={t("insights.teacherResults")}>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[40rem] text-sm">
          <thead className="text-left text-xs text-muted">
            <tr className="border-b border-line">
              <th className="py-2 font-medium">{t("insights.teacher")}</th>
              <th className="py-2 text-right font-medium">{t("insights.groupsStudents")}</th>
              <th className="py-2 text-right font-medium">{t("insights.lessons")}</th>
              <th className="w-40 py-2 pl-4 font-medium">{t("insights.attendance")}</th>
              <th className="py-2 text-right font-medium">{t("insights.avgGrade")}</th>
              <th className="py-2 text-right font-medium">{t("insights.homeworks")}</th>
              <th className="py-2 text-right font-medium">{t("insights.left")}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((r) => (
              <tr key={r.teacher_id}>
                <td className="py-2">
                  <Link href={`/admin/users/${r.teacher_id}`} className="flex items-center gap-2 hover:underline">
                    <Avatar user={{ id: r.teacher_id, full_name: r.full_name, photo_path: r.photo_path }} size="sm" />
                    <span className="font-medium">{r.full_name}</span>
                  </Link>
                </td>
                <td className="py-2 text-right">{r.groups} / {r.students}</td>
                <td className="py-2 text-right">{r.lessons}</td>
                <td className="py-2 pl-4"><div className="w-48"><RateBar value={r.attendance} lowLabel={t("insights.low")} /></div></td>
                <td className={`py-2 text-right font-medium ${r.avgGrade != null && r.avgGrade < 60 ? "text-danger" : ""}`}>
                  {r.avgGrade ?? "—"}
                  {r.gradeCount > 0 && <span className="ml-1 text-xs font-normal text-muted">({r.gradeCount})</span>}
                </td>
                <td className="py-2 text-right">{r.homeworks}</td>
                <td className={`py-2 text-right ${r.left ? "font-medium text-danger" : "text-muted"}`}>{r.left}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs text-muted">{t("insights.teacherHint")}</p>
    </Card>
  );
}

function RiskTab({ t, params }) {
  const all = riskList();
  const level = params.level === "all" ? "all" : "high";
  const rows = level === "all" ? all : all.filter((s) => s.score >= 2);
  const paging = paginate(rows, params.page, 30);
  const signalText = (key, value) =>
    key === "debt" ? t("insights.signals.debt", { amount: formatMoney(value) }) : t(`insights.signals.${key}`, { value });
  return (
    <>
      <p className="text-sm text-muted">{t("insights.riskIntro")}</p>
      <nav className="flex gap-2">
        {["high", "all"].map((key) => (
          <Link
            key={key}
            href={`/admin/insights?tab=risk${key === "all" ? "&level=all" : ""}`}
            className={`rounded-full px-3 py-1.5 text-sm font-medium ring-1 ${
              key === level ? "bg-danger text-on-primary ring-danger" : "bg-surface text-muted ring-line hover:bg-soft"
            }`}
          >
            {t(`insights.levels.${key}`)} ({key === "all" ? all.length : all.filter((s) => s.score >= 2).length})
          </Link>
        ))}
      </nav>
      {paging.total === 0 ? (
        <p className="rounded-2xl bg-surface px-4 py-3 text-sm text-muted ring-1 ring-line">{t("insights.noRisk")}</p>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {paging.items.map((s) => (
            <li key={s.id} className={`rounded-2xl border-l-4 bg-surface p-3 shadow-sm ring-1 ring-line ${s.score >= 2 ? "border-danger" : "border-accent"}`}>
              <Link href={`/admin/users/${s.id}`} className="flex items-center gap-2 hover:underline">
                <Avatar user={s} size="sm" />
                <span className="min-w-0">
                  <span className="block truncate font-medium">{s.full_name}</span>
                  <span className="block truncate text-xs text-muted">{s.groups.join(", ")}{s.phone && ` · ${s.phone}`}</span>
                </span>
              </Link>
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {RISK_SIGNALS.filter((key) => key in s.signals).map((key) => (
                  <li key={key} className={`rounded-full px-2 py-0.5 text-xs font-medium ${key === "debt" ? "bg-accent-soft text-accent" : "bg-danger-soft text-danger"}`}>
                    {signalText(key, s.signals[key])}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      )}
      <Pager paging={paging} params={{ tab: "risk", ...(level === "all" ? { level } : {}) }} basePath="/admin/insights" labels={pagerLabels(t)} />
    </>
  );
}
