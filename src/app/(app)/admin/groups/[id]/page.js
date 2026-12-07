import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { STAFF_ROLES } from "@/lib/permissions";
import { getAvailableStudents, getGroup, getGroupSchedule, getGroupStudents } from "@/lib/groups";
import { getUser, listActiveByRole } from "@/lib/users";
import { toId } from "@/lib/format";
import ActionForm from "@/components/action-form";
import { Card, Field, PageHeader, inputClass } from "@/components/ui";
import GroupFields from "../group-fields";
import {
  addScheduleItem,
  addStudentToGroup,
  removeScheduleItem,
  removeStudentFromGroup,
  updateGroup,
} from "../actions";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("groups.editTitle") };
}

const smallButton = "rounded-lg bg-zinc-900 px-3 py-2 text-sm font-medium text-white hover:bg-zinc-700 disabled:opacity-60";
const removeButton = "rounded-lg px-2 py-1 text-sm text-red-700 hover:bg-red-50";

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
  const groupId = <input type="hidden" name="group_id" value={group.id} />;

  return (
    <div className="space-y-4">
      <PageHeader title={group.name} back={{ href: "/admin/groups", label: t("groups.title") }} />
      {justCreated && (
        <p role="status" className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700">{t("groups.created")}</p>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title={t("groups.editTitle")}>
          <ActionForm action={updateGroup} submitLabel={t("common.save")} pendingLabel={t("common.saving")}>
            {groupId}
            <GroupFields t={t} group={group} teachers={teachers} />
          </ActionForm>
        </Card>

        <Card title={t("groups.schedule")}>
          {schedule.length === 0 ? (
            <p className="mb-3 text-sm text-zinc-600">{t("groups.noSchedule")}</p>
          ) : (
            <ul className="mb-3 divide-y divide-zinc-200">
              {schedule.map((s) => (
                <li key={s.id} className="flex items-center justify-between py-2">
                  <span>
                    {t(`weekdays.${s.weekday}`)} · {s.start_time}–{s.end_time}
                  </span>
                  <form action={removeScheduleItem}>
                    {groupId}
                    <input type="hidden" name="schedule_id" value={s.id} />
                    <button type="submit" className={removeButton}>{t("common.remove")}</button>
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
          </ActionForm>
        </Card>
      </div>

      <Card title={`${t("groups.students")} (${students.length})`}>
        {available.length === 0 ? (
          <p className="mb-3 text-sm text-zinc-600">{t("groups.noAvailableStudents")}</p>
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
          <p className="text-sm text-zinc-600">{t("groups.noStudents")}</p>
        ) : (
          <ul className="divide-y divide-zinc-200">
            {students.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-3 py-2">
                <Link href={`/admin/users/${s.id}`} className="min-w-0 hover:underline">
                  <span className={s.is_active ? "" : "text-zinc-400 line-through"}>{s.full_name}</span>
                  {s.phone && <span className="ml-2 text-sm text-zinc-500">{s.phone}</span>}
                </Link>
                <form action={removeStudentFromGroup}>
                  {groupId}
                  <input type="hidden" name="student_id" value={s.id} />
                  <button type="submit" className={removeButton}>{t("common.remove")}</button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
