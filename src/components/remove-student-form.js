import { LEAVE_REASONS } from "@/lib/groups";
import { removeButton } from "@/components/ui";
import ConfirmButton from "@/components/confirm-button";

// Remove a student from a group, saying why: left or graduated (shown in the monthly report).
export default function RemoveStudentForm({ action, groupId, studentId, t }) {
  return (
    <form action={action} className="flex shrink-0 items-center gap-1">
      <input type="hidden" name="group_id" value={groupId} />
      <input type="hidden" name="student_id" value={studentId} />
      <select name="reason" defaultValue="left" aria-label={t("groups.removeReason")} className="rounded-lg border border-line-strong bg-surface px-2 py-1 text-sm">
        {LEAVE_REASONS.map((r) => (
          <option key={r} value={r}>{t(`groups.reasons.${r}`)}</option>
        ))}
      </select>
      <ConfirmButton message={t("common.confirmAction")} className={removeButton}>{t("common.remove")}</ConfirmButton>
    </form>
  );
}
