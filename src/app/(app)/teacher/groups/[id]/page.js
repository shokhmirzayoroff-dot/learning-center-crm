import { getT } from "@/i18n";
import { requireTeacherGroup } from "@/lib/teacher";
import { getAvailableStudents, getGroupStudents } from "@/lib/groups";
import ActionForm from "@/components/action-form";
import { Card, inputClass, smallButton, removeButton } from "@/components/ui";
import Avatar from "@/components/avatar";
import { addGroupStudent, removeGroupStudent } from "./actions";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("teacher.tabs.students") };
}

export default async function TeacherGroupStudentsPage({ params }) {
  const { group } = await requireTeacherGroup((await params).id);
  const t = await getT();
  const students = getGroupStudents(group.id);
  const available = getAvailableStudents(group.id);
  const groupId = <input type="hidden" name="group_id" value={group.id} />;

  return (
    <Card title={`${t("groups.students")} (${students.length})`} tone="secondary">
      {available.length === 0 ? (
        <p className="mb-3 text-sm text-muted">{t("groups.noAvailableStudents")}</p>
      ) : (
        <ActionForm action={addGroupStudent} submitLabel={t("common.add")} className="mb-3 flex flex-wrap items-start gap-2" buttonClassName={smallButton}>
          {groupId}
          <select name="student_id" required defaultValue="" aria-label={t("groups.addStudent")} className={`${inputClass} sm:max-w-sm`}>
            <option value="" disabled>{t("groups.chooseStudent")}</option>
            {available.map((s) => (
              <option key={s.id} value={s.id}>{s.full_name} (@{s.username})</option>
            ))}
          </select>
        </ActionForm>
      )}
      {students.length === 0 ? (
        <p className="text-sm text-muted">{t("groups.noStudents")}</p>
      ) : (
        <ul className="divide-y divide-line">
          {students.map((s) => (
            <li key={s.id} className="flex items-center justify-between gap-3 py-2">
              <div className="flex min-w-0 items-center gap-2">
                <Avatar user={s} size="sm" />
                <span className={s.is_active ? "" : "text-muted/60 line-through"}>{s.full_name}</span>
                {s.phone && <span className="ml-2 text-sm text-muted">{s.phone}</span>}
              </div>
              <form action={removeGroupStudent}>
                {groupId}
                <input type="hidden" name="student_id" value={s.id} />
                <button type="submit" className={removeButton}>{t("common.remove")}</button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
