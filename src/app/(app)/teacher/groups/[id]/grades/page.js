import { getT } from "@/i18n";
import { listGrades, listHomeworks, requireTeacherGroup } from "@/lib/teacher";
import { getGroupStudents } from "@/lib/groups";
import { MAX_SCORE } from "@/lib/validation";
import ActionForm from "@/components/action-form";
import { Card, Field, inputClass, removeButton } from "@/components/ui";
import { addGrade, deleteGrade } from "../actions";
import ConfirmButton from "@/components/confirm-button";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("teacher.tabs.grades") };
}

// Score colour: green from 80, amber from 50, red below.
const scoreStyle = (score) =>
  score >= 80 ? "bg-success-soft text-success" : score >= 50 ? "bg-accent-soft text-accent" : "bg-danger-soft text-danger";

export default async function GradesPage({ params }) {
  const { group } = await requireTeacherGroup((await params).id);
  const t = await getT();
  const students = getGroupStudents(group.id).filter((s) => s.is_active);
  const homeworks = listHomeworks(group.id);
  const grades = listGrades(group.id);

  return (
    <div className="grid gap-4 lg:grid-cols-[22rem_1fr] [&>*]:min-w-0">
      <Card title={t("teacher.grades.new")} tone="accent">
        {students.length === 0 ? (
          <p className="text-sm text-muted">{t("teacher.addStudentsFirst")}</p>
        ) : (
          <ActionForm action={addGrade} submitLabel={t("common.save")} pendingLabel={t("common.saving")} resetOnSuccess>
            <input type="hidden" name="group_id" value={group.id} />
            <Field label={t("teacher.grades.student")} htmlFor="student_id">
              <select id="student_id" name="student_id" required defaultValue="" className={inputClass}>
                <option value="" disabled>{t("teacher.grades.chooseStudent")}</option>
                {students.map((s) => (
                  <option key={s.id} value={s.id}>{s.full_name}</option>
                ))}
              </select>
            </Field>
            <Field label={t("teacher.grades.homework")} htmlFor="homework_id">
              <select id="homework_id" name="homework_id" defaultValue="" className={inputClass}>
                <option value="">{t("teacher.grades.noHomework")}</option>
                {homeworks.map((h) => (
                  <option key={h.id} value={h.id}>{h.title}</option>
                ))}
              </select>
            </Field>
            <Field label={t("teacher.grades.score")} htmlFor="score">
              <input id="score" name="score" type="number" min="0" max={MAX_SCORE} step="1" inputMode="numeric" required className={inputClass} />
            </Field>
            <Field label={`${t("teacher.grades.comment")} (${t("common.optional")})`} htmlFor="comment">
              <input id="comment" name="comment" maxLength={500} className={inputClass} />
            </Field>
          </ActionForm>
        )}
      </Card>

      <Card title={`${t("teacher.tabs.grades")} (${grades.length})`}>
        {grades.length === 0 ? (
          <p className="text-sm text-muted">{t("teacher.grades.empty")}</p>
        ) : (
          <ul className="divide-y divide-line">
            {grades.map((g) => (
              <li key={g.id} className="flex items-start gap-3 py-2">
                <span className={`mt-0.5 w-12 shrink-0 rounded-lg py-1 text-center font-semibold ${scoreStyle(g.score)}`}>{g.score}</span>
                <div className="min-w-0 flex-1">
                  <div className="font-medium">{g.student}</div>
                  <div className="text-sm text-muted">
                    {g.homework ?? t("teacher.grades.noHomework")} · {g.graded_at.slice(0, 10)}
                  </div>
                  {g.comment && <div className="mt-0.5 text-sm">{g.comment}</div>}
                </div>
                <form action={deleteGrade}>
                  <input type="hidden" name="group_id" value={group.id} />
                  <input type="hidden" name="grade_id" value={g.id} />
                  <ConfirmButton message={t("common.confirmAction")} className={removeButton}>{t("teacher.grades.delete")}</ConfirmButton>
                </form>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
