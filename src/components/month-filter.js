import { inputClass } from "@/components/ui";
import GetForm from "@/components/get-form";

// GET form with a month picker; extra filters (selects) can be passed as children.
export default function MonthFilter({ month, label, submitLabel, children, className = "" }) {
  return (
    <GetForm className={`flex flex-wrap items-end gap-2 rounded-xl bg-primary-soft/60 p-3 ring-1 ring-primary/20 ${className}`}>
      <label className="text-sm">
        <span className="mb-1 block font-medium">{label}</span>
        <input type="month" name="month" defaultValue={month} required className={inputClass} />
      </label>
      {children}
      <button type="submit" className="rounded-lg border border-line-strong bg-surface px-4 py-2 hover:bg-soft">
        {submitLabel}
      </button>
    </GetForm>
  );
}
