import { Field, inputClass } from "@/components/ui";
import { HOMEWORK_FILE_ACCEPT } from "@/lib/homework-files";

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
      <Field label={`${t("teacher.homeworks.file")} (${t("common.optional")})`} htmlFor="file">
        {homework?.file_name && (
          <div className="mb-2 flex flex-wrap items-center gap-3 text-sm">
            <a href={`/homework-file/${homework.id}`} target="_blank" className="font-medium text-primary hover:underline">
              📎 {homework.file_name}
            </a>
            <label className="flex items-center gap-1.5 text-muted">
              <input type="checkbox" name="remove_file" value="1" /> {t("teacher.homeworks.removeFile")}
            </label>
          </div>
        )}
        <input id="file" name="file" type="file" accept={HOMEWORK_FILE_ACCEPT} className={`${inputClass} text-sm`} />
        <p className="mt-1 text-xs text-muted">{t("teacher.homeworks.fileHint")}</p>
      </Field>
    </>
  );
}
