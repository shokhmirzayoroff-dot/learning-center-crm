import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { STAFF_ROLES } from "@/lib/permissions";
import { findConflicts, getAvailableStudents, getGroup, getGroupSchedule, getGroupStudents, listGroups } from "@/lib/groups";
import { getUser, listActiveByRole } from "@/lib/users";
import { formatMoney, toId } from "@/lib/format";
import ActionForm from "@/components/action-form";
import { Card, Field, PageHeader, inputClass, removeButton, smallButton } from "@/components/ui";
import Avatar from "@/components/avatar";
import RemoveStudentForm from "@/components/remove-student-form";
import GroupFields from "../group-fields";
import ConfirmButton from "@/components/confirm-button";
import {
  addScheduleItem,
  addStudentToGroup,
  removeScheduleItem,
  removeStudentFromGroup,
  setStudentDiscount,
  transferStudentAction,
  updateGroup,
} from "../actions";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("groups.editTitle") };
}


export default async function EditGroupPage({ params, searchParams }) {
  await requireUser(STAFF_ROLES);
  const t = await getT();
  const group = getGroup(toId((await params).id));
  if (!group) notFound();

  const schedule = getGroupSchedule(group.id);
  const students = getGroupStudents(group.id);
  const available = getAvailableStudents(group.id);
  const teachers = listActiveByRole("teacher");
  // Keep the current teacher selectable even if they were deactivated.
  if (group.teacher_id && !teachers.some((x) => x.id === group.teacher_id)) {
    const current = getUser(group.teacher_id);
    if (current) teachers.unshift(current);
  }
  const justCreated = (await searchParams).created === "1";
  const otherGroups = listGroups().filter((g) => g.id !== group.id);
  const full = group.capacity && students.length >= group.capacity;
  const groupId = <input type="hidden" name="group_id" value={group.id} />;

  return (
    <div className="space-y-4">
      <PageHeader title={group.name} back={{ href: "/admin/groups", label: t("groups.title") }} />
      {justCreated && (
        <p role="status" className="rounded-lg bg-success-soft px-3 py-2 text-sm text-success">{t("groups.created")}</p>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title={t("groups.editTitle")} tone="primary">
          <ActionForm action={updateGroup} submitLabel={t("common.save")} pendingLabel={t("common.saving")}>
            {groupId}
            <GroupFields t={t} group={group} teachers={teachers} />
          </ActionForm>
        </Card>

        <Card title={t("groups.schedule")} tone="secondary">
          {schedule.length === 0 ? (
            <p className="mb-3 text-sm text-muted">{t("groups.noSchedule")}</p>
          ) : (
            <ul className="mb-3 divide-y divide-line">
              {schedule.map((s) => (
                <li key={s.id} className="flex items-center justify-between gap-2 py-2">
                  <span>
                    {t(`weekdays.${s.weekday}`)} · {s.start_time}–{s.end_time}
                    {findConflicts(group, s).map((c, i) => (
                      <span key={i} className="mt-0.5 block text-xs text-danger">
                        ⚠ {t("groups.busyWith", { group: c.group_name, time: `${c.start_time}–${c.end_time}`, what: c.same_teacher ? c.teacher : t("groups.roomLabel", { room: c.room }) })}
                      </span>
                    ))}
                  </span>
                  <form action={removeScheduleItem}>
                    {groupId}
                    <input type="hidden" name="schedule_id" value={s.id} />
                    <ConfirmButton message={t("common.confirmAction")} className={removeButton}>{t("common.remove")}</ConfirmButton>
                  </form>
                </li>
              ))}
            </ul>
          )}
          <ActionForm action={addScheduleItem} submitLabel={t("groups.addLesson")} className="space-y-3" buttonClassName={smallButton}>
            {groupId}
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              <div className="col-span-2 sm:col-span-1">
              <Field label={t("groups.weekday")} htmlFor="weekday">
                <select id="weekday" name="weekday" className={inputClass}>
                  {[1, 2, 3, 4, 5, 6, 7].map((d) => (
                    <option key={d} value={d}>{t(`weekdays.${d}`)}</option>
                  ))}
                </select>
              </Field>
              </div>
              <Field label={t("groups.startTime")} htmlFor="start_time">
                <input id="start_time" name="start_time" type="time" defaultValue="09:00" required className={inputClass} />
              </Field>
              <Field label={t("groups.endTime")} htmlFor="end_time">
                <input id="end_time" name="end_time" type="time" defaultValue="10:30" required className={inputClass} />
              </Field>
            </div>
            <label className="flex items-center gap-2 text-sm text-muted">
              <input type="checkbox" name="force" value="1" className="h-4 w-4" />
              {t("groups.forceAdd")}
            </label>
          </ActionForm>
        </Card>
      </div>

      <Card title={`${t("groups.students")} (${students.length}${group.capacity ? ` / ${group.capacity}` : ""})`} tone="accent">
        {full ? (
          <p className="mb-3 rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">{t("groups.errors.full", { capacity: group.capacity })}</p>
        ) : available.length === 0 ? (
          <p className="mb-3 text-sm text-muted">{t("groups.noAvailableStudents")}</p>
        ) : (
          <ActionForm action={addStudentToGroup} submitLabel={t("common.add")} className="mb-3 flex flex-wrap items-start gap-2" buttonClassName={smallButton}>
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
              <li key={s.id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-2">
                <Link href={`/admin/users/${s.id}`} className="flex min-w-0 items-center gap-2 hover:underline">
                  <Avatar user={s} size="sm" />
                  <span className={s.is_active ? "" : "text-muted/60 line-through"}>{s.full_name}</span>
                  {s.phone && <span className="ml-2 text-sm text-muted">{s.phone}</span>}
                  {s.discount > 0 && (
                    <span className="rounded-full bg-secondary-soft px-2 py-0.5 text-xs font-medium text-secondary">
                      {t("groups.discountBadge", { amount: formatMoney(s.discount) })}
                    </span>
                  )}
                </Link>
                <div className="flex flex-wrap items-center gap-2">
                  <ActionForm action={setStudentDiscount} className="flex items-center gap-1" submitLabel={t("common.save")} buttonClassName="rounded-lg border border-line-strong px-2 py-1.5 text-xs hover:bg-soft">
                    {groupId}
                    <input type="hidden" name="student_id" value={s.id} />
                    <input
                      name="discount"
                      type="number"
                      min="0"
                      max={group.monthly_fee}
                      step="1000"
                      defaultValue={s.discount || ""}
                      placeholder={t("groups.discount")}
                      title={t("groups.discountHint")}
                      aria-label={t("groups.discount")}
                      className="w-28 rounded-lg border border-line-strong bg-surface px-2 py-1.5 text-sm"
                    />
                  </ActionForm>
                  {otherGroups.length > 0 && (
                    <ActionForm action={transferStudentAction} className="flex items-center gap-1" submitLabel={t("groups.transfer")} buttonClassName="rounded-lg border border-line-strong px-2 py-1.5 text-xs hover:bg-soft">
                      {groupId}
                      <input type="hidden" name="student_id" value={s.id} />
                      <select name="to_group_id" required defaultValue="" aria-label={t("groups.transferTo")} className="w-36 rounded-lg border border-line-strong bg-surface px-2 py-1.5 text-sm">
                        <option value="" disabled>{t("groups.transferTo")}</option>
                        {otherGroups.map((g) => (
                          <option key={g.id} value={g.id}>{g.name}</option>
                        ))}
                      </select>
                    </ActionForm>
                  )}
                  <RemoveStudentForm action={removeStudentFromGroup} groupId={group.id} studentId={s.id} t={t} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
