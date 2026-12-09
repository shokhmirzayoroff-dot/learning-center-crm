import { Field, inputClass } from "@/components/ui";
import { LEAD_SOURCE_LIST, LEAD_STATUS_LIST } from "@/lib/validation";

// Inputs shared by the new-lead and edit-lead forms.
export default function LeadFields({ t, lead, groups }) {
  // "won" is reached by converting to a student, not chosen by hand.
  const statuses = lead?.student_id ? ["won"] : LEAD_STATUS_LIST.filter((s) => s !== "won");
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("users.fullName")} htmlFor="full_name">
          <input id="full_name" name="full_name" defaultValue={lead?.full_name} required maxLength={100} className={inputClass} />
        </Field>
        <Field label={t("users.phone")} htmlFor="phone">
          <input id="phone" name="phone" type="tel" defaultValue={lead?.phone} required placeholder="+998 90 123 45 67" className={inputClass} />
        </Field>
        <Field label={t("leads.course")} htmlFor="course">
          <input id="course" name="course" defaultValue={lead?.course ?? ""} maxLength={100} placeholder={t("leads.coursePlaceholder")} className={inputClass} />
        </Field>
        <Field label={t("leads.source")} htmlFor="source">
          <select id="source" name="source" defaultValue={lead?.source ?? ""} className={inputClass}>
            <option value="">—</option>
            {LEAD_SOURCE_LIST.map((s) => (
              <option key={s} value={s}>{t(`leads.sources.${s}`)}</option>
            ))}
          </select>
        </Field>
        <Field label={t("common.status")} htmlFor="status">
          <select id="status" name="status" defaultValue={lead?.status ?? "new"} className={inputClass}>
            {statuses.map((s) => (
              <option key={s} value={s}>{t(`leads.statuses.${s}`)}</option>
            ))}
          </select>
        </Field>
        <Field label={t("leads.trialDate")} htmlFor="trial_date">
          <input id="trial_date" name="trial_date" type="date" defaultValue={lead?.trial_date ?? ""} className={inputClass} />
        </Field>
        <Field label={t("leads.group")} htmlFor="group_id">
          <select id="group_id" name="group_id" defaultValue={lead?.group_id ?? ""} className={inputClass}>
            <option value="">—</option>
            {groups.map((g) => (
              <option key={g.id} value={g.id}>{g.name}</option>
            ))}
          </select>
        </Field>
      </div>
      <Field label={t("leads.note")} htmlFor="note">
        <textarea id="note" name="note" defaultValue={lead?.note ?? ""} maxLength={500} rows={3} placeholder={t("leads.notePlaceholder")} className={inputClass} />
      </Field>
    </>
  );
}
