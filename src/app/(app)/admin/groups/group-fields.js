import { Field, inputClass } from "@/components/ui";

// Shared inputs for the create and edit group forms.
export default function GroupFields({ t, group, teachers }) {
  return (
    <>
      <Field label={t("groups.name")} htmlFor="name">
        <input id="name" name="name" defaultValue={group?.name} required maxLength={100} className={inputClass} />
      </Field>
      <Field label={t("groups.teacher")} htmlFor="teacher_id">
        <select id="teacher_id" name="teacher_id" defaultValue={group?.teacher_id ?? ""} className={inputClass}>
          <option value="">{t("groups.noTeacher")}</option>
          {teachers.map((teacher) => (
            <option key={teacher.id} value={teacher.id}>{teacher.full_name} (@{teacher.username})</option>
          ))}
        </select>
      </Field>
      <Field label={t("groups.monthlyFee")} htmlFor="monthly_fee">
        <input id="monthly_fee" name="monthly_fee" type="number" min="0" step="1000" inputMode="numeric" defaultValue={group?.monthly_fee ?? 0} required className={inputClass} />
      </Field>
    </>
  );
}
