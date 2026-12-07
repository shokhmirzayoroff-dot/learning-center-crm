import { Field, inputClass } from "@/components/ui";

// Shared inputs for creating and editing a homework.
export default function HomeworkFields({ t, homework }) {
  return (
    <>
      <Field label={t("teacher.homeworks.title")} htmlFor="title">
        <input id="title" name="title" defaultValue={homework?.title} required maxLength={200} className={inputClass} />
      </Field>
      <Field label={`${t("teacher.homeworks.description")} (${t("common.optional")})`} htmlFor="description">
        <textarea id="description" name="description" rows={3} defaultValue={homework?.description ?? ""} maxLength={5000} className={inputClass} />
      </Field>
      <Field label={`${t("teacher.homeworks.dueDate")} (${t("common.optional")})`} htmlFor="due_date">
        <input id="due_date" name="due_date" type="date" defaultValue={homework?.due_date ?? ""} className={`${inputClass} sm:max-w-xs`} />
      </Field>
    </>
  );
}
