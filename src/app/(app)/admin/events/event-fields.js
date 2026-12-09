import { Field, inputClass } from "@/components/ui";
import { EVENT_KINDS } from "@/lib/promos";

// Form fields of an event or free lesson (new and edit).
export default function EventFields({ t, event }) {
  const [date, time] = (event?.starts_at ?? " ").split(" ");
  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={t("events.kind")} htmlFor="kind">
          <select id="kind" name="kind" defaultValue={event?.kind ?? "free_lesson"} className={inputClass}>
            {EVENT_KINDS.map((k) => <option key={k} value={k}>{t(`events.kinds.${k}`)}</option>)}
          </select>
        </Field>
        <Field label={`${t("events.capacity")} (${t("common.optional")})`} hint={t("events.capacityHint")} htmlFor="capacity">
          <input id="capacity" name="capacity" type="number" min="1" defaultValue={event?.capacity ?? ""} className={inputClass} />
        </Field>
      </div>
      <Field label={t("promos.titleField")} htmlFor="title">
        <input id="title" name="title" required maxLength={80} defaultValue={event?.title ?? ""} placeholder={t("events.titlePlaceholder")} className={inputClass} />
      </Field>
      <Field label={`${t("events.description")} (${t("common.optional")})`} htmlFor="description">
        <textarea id="description" name="description" rows={3} maxLength={600} defaultValue={event?.description ?? ""} className={inputClass} />
      </Field>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label={t("events.date")} htmlFor="date">
          <input id="date" name="date" type="date" required defaultValue={date} className={inputClass} />
        </Field>
        <Field label={t("events.time")} htmlFor="time">
          <input id="time" name="time" type="time" required defaultValue={time} className={inputClass} />
        </Field>
        <Field label={`${t("events.place")} (${t("common.optional")})`} htmlFor="place">
          <input id="place" name="place" maxLength={120} defaultValue={event?.place ?? ""} placeholder={t("events.placePlaceholder")} className={inputClass} />
        </Field>
      </div>
      <Field label={`${t("promos.image")} (${t("common.optional")})`} hint={t("promos.imageHint")} htmlFor="image">
        <input id="image" name="image" type="file" accept="image/jpeg,image/png,image/webp" className="block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-primary-soft file:px-3 file:py-2 file:font-medium file:text-primary" />
      </Field>
      {event?.image_path && (
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="remove_image" value="1" className="h-4 w-4" /> {t("promos.removeImage")}
        </label>
      )}
      <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium">
        <label className="flex items-center gap-2">
          <input type="checkbox" name="is_public" value="1" defaultChecked={event ? !!event.is_public : true} className="h-4 w-4" /> {t("events.public")}
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" name="is_active" value="1" defaultChecked={event ? !!event.is_active : true} className="h-4 w-4" /> {t("promos.active")}
        </label>
      </div>
    </div>
  );
}
