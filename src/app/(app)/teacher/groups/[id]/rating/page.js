import { getT } from "@/i18n";
import { requireTeacherGroup } from "@/lib/teacher";
import { getGroupStudents } from "@/lib/groups";
import { pickMonth } from "@/lib/dates";
import { groupBonuses, rating } from "@/lib/points";
import ActionForm from "@/components/action-form";
import MonthFilter from "@/components/month-filter";
import { Card, Field, inputClass } from "@/components/ui";
import Avatar from "@/components/avatar";
import { addBonusAction } from "../actions";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("rating.title") };
}

const MEDAL = ["🥇", "🥈", "🥉"];

// Group rating for a month, extra points (bonus or penalty) and certificates.
export default async function TeacherRatingPage({ params, searchParams }) {
  const { group } = await requireTeacherGroup((await params).id);
  const t = await getT();
  const month = pickMonth((await searchParams).month);
  const rows = rating(month, group.id);
  const students = getGroupStudents(group.id).filter((s) => s.is_active);
  const bonuses = groupBonuses(group.id);

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_22rem] [&>*]:min-w-0">
      <div className="space-y-4">
        <MonthFilter month={month} label={t("payments.month")} submitLabel={t("dashboard.showMonth")} />
        <Card tone="secondary" title={t("rating.groupTitle", { month })}>
          {rows.length === 0 ? (
            <p className="text-sm text-muted">{t("teacher.addStudentsFirst")}</p>
          ) : (
            <ol className="divide-y divide-line">
              {rows.map((r) => (
                <li key={r.id} className="flex items-center gap-3 py-2">
                  <span className="w-8 shrink-0 text-center text-sm font-semibold text-muted">{MEDAL[r.place - 1] ?? r.place}</span>
                  <Avatar user={r} size="sm" />
                  <span className="min-w-0 flex-1 truncate">{r.full_name}</span>
                  <a href={`/print/certificate/${group.id}/${r.id}`} target="_blank" className="hidden shrink-0 text-xs text-primary hover:underline sm:inline">
                    {t("certificate.short")}
                  </a>
                  <span className="w-20 shrink-0 text-right text-sm font-semibold">{t("rewards.pointsValue", { count: r.points })}</span>
                </li>
              ))}
            </ol>
          )}
          <p className="mt-3 text-xs text-muted">{t("rating.hint")}</p>
        </Card>
      </div>

      <div className="space-y-4">
        <Card tone="accent" title={t("rewards.bonusTitle")}>
          {students.length === 0 ? (
            <p className="text-sm text-muted">{t("teacher.addStudentsFirst")}</p>
          ) : (
            <ActionForm action={addBonusAction} submitLabel={t("common.save")} pendingLabel={t("common.saving")} resetOnSuccess>
              <input type="hidden" name="group_id" value={group.id} />
              <Field label={t("teacher.grades.student")} htmlFor="student_id">
                <select id="student_id" name="student_id" required defaultValue="" className={inputClass}>
                  <option value="" disabled>{t("teacher.grades.chooseStudent")}</option>
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>{s.full_name}</option>
                  ))}
                </select>
              </Field>
              <Field label={t("rewards.bonusPoints")} htmlFor="points" hint={t("rewards.bonusHint")}>
                <input id="points" name="points" type="number" min="-100" max="100" step="1" required className={inputClass} />
              </Field>
              <Field label={t("rewards.bonusReason")} htmlFor="reason">
                <input id="reason" name="reason" required maxLength={200} placeholder={t("rewards.bonusPlaceholder")} className={inputClass} />
              </Field>
            </ActionForm>
          )}
        </Card>
        {bonuses.length > 0 && (
          <Card title={t("rewards.recentBonuses")}>
            <ul className="divide-y divide-line text-sm">
              {bonuses.map((b) => (
                <li key={b.id} className="flex justify-between gap-3 py-2">
                  <span className="min-w-0">
                    <span className="block truncate font-medium">{b.full_name}</span>
                    <span className="block truncate text-xs text-muted">{b.reason} · {b.created_at.slice(0, 10)}</span>
                  </span>
                  <span className={`shrink-0 font-semibold ${b.points > 0 ? "text-success" : "text-danger"}`}>
                    {b.points > 0 ? `+${b.points}` : b.points}
                  </span>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </div>
    </div>
  );
}
