import Link from "next/link";
import { getT } from "@/i18n";
import { attendanceSheet, canTakeAttendance, getLesson, lastLessonDays, lessonWeekdays, recentAttendanceDates, requireTeacherGroup } from "@/lib/teacher";
import { isValidDate, today } from "@/lib/dates";
import ActionForm from "@/components/action-form";
import { Card, Field, inputClass } from "@/components/ui";
import Avatar from "@/components/avatar";
import { saveGroupAttendance } from "../actions";
import GetForm from "@/components/get-form";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("teacher.tabs.attendance") };
}

// Colour of each status pill when selected.
const STATUS_STYLE = {
  present: "peer-checked:bg-success peer-checked:text-surface",
  late: "peer-checked:bg-accent peer-checked:text-surface",
  absent: "peer-checked:bg-danger peer-checked:text-surface",
};

export default async function AttendancePage({ params, searchParams }) {
  const { group } = await requireTeacherGroup((await params).id);
  const t = await getT();
  const requested = (await searchParams).date;
  // Without a chosen date: today, or the latest lesson day when today has no lesson.
  const lessonDays = lastLessonDays(group.id);
  const date = isValidDate(requested) ? requested : canTakeAttendance(group.id, today()) ? today() : (lessonDays[0] ?? today());
  const allowed = date <= today() && canTakeAttendance(group.id, date);
  const weekdays = lessonWeekdays(group.id);
  const sheet = attendanceSheet(group.id, date);
  const recent = recentAttendanceDates(group.id);
  const lesson = getLesson(group.id, date);
  const base = `/teacher/groups/${group.id}/attendance`;

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_16rem] [&>*]:min-w-0">
      <div className="space-y-4">
        <Card tone="primary">
          {/* GET form: the date lives in the URL. */}
          <GetForm className="flex flex-wrap items-end gap-2">
            <label className="min-w-0 flex-1 basis-40 text-sm font-medium text-fg">
              {t("teacher.attendance.date")}
              <input type="date" name="date" defaultValue={date} max={today()} className={`${inputClass} mt-1`} />
            </label>
            <button type="submit" className="rounded-lg border border-primary/30 bg-surface px-4 py-2 font-medium text-primary hover:bg-primary-soft">
              {t("teacher.attendance.show")}
            </button>
          </GetForm>
        </Card>

        <Card>
          {!allowed ? (
            <div className="space-y-3 text-sm">
              <p role="alert" className="rounded-xl bg-accent-soft px-3 py-2 text-accent">
                {date > today()
                  ? t("teacher.errors.future")
                  : t("teacher.attendance.noLessonDay", { days: weekdays.map((d) => t(`weekdaysShort.${d}`)).join(", ") })}
              </p>
              {lessonDays.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-muted">{t("teacher.attendance.lessonDays")}</span>
                  {lessonDays.map((d) => (
                    <Link key={d} href={`${base}?date=${d}`} className="rounded-full bg-primary-soft px-3 py-1 font-medium text-primary hover:underline">
                      {d}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          ) : sheet.length === 0 ? (
            <p className="text-sm text-muted">{t("teacher.addStudentsFirst")}</p>
          ) : (
            // key: another date gives a fresh form with that date's saved values.
            <ActionForm key={date} draft={`attendance-${group.id}-${date}`} action={saveGroupAttendance} submitLabel={t("teacher.attendance.save")} pendingLabel={t("common.saving")}>
              <input type="hidden" name="group_id" value={group.id} />
              <input type="hidden" name="date" value={date} />
              <div className="mb-3 grid gap-3 rounded-xl bg-secondary-soft/50 p-3 sm:grid-cols-2">
                <Field label={`${t("teacher.lesson.topic")} (${t("common.optional")})`} htmlFor="topic">
                  <input id="topic" name="topic" defaultValue={lesson?.topic ?? ""} maxLength={200} placeholder={t("teacher.lesson.topicHint")} className={inputClass} />
                </Field>
                <Field label={`${t("teacher.lesson.notes")} (${t("common.optional")})`} htmlFor="notes">
                  <textarea id="notes" name="notes" rows={1} defaultValue={lesson?.notes ?? ""} maxLength={2000} className={inputClass} />
                </Field>
              </div>
              <ul className="divide-y divide-line">
                {sheet.map((s) => (
                  <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                    <div className="flex items-center gap-2">
                      <Avatar user={s} size="sm" />
                      <div>
                        <div>{s.full_name}</div>
                        {!s.status && <div className="text-xs text-muted">{t("teacher.attendance.notMarked")}</div>}
                      </div>
                    </div>
                    <div className="flex overflow-hidden rounded-lg border border-line-strong text-sm" role="radiogroup" aria-label={s.full_name}>
                      {["present", "late", "absent"].map((status) => (
                        <label key={status} className="cursor-pointer">
                          <input
                            type="radio"
                            name={`status_${s.id}`}
                            value={status}
                            defaultChecked={(s.status ?? "present") === status}
                            className="peer sr-only"
                          />
                          <span className={`block px-3 py-1.5 text-muted hover:bg-soft peer-focus-visible:ring-2 peer-focus-visible:ring-primary ${STATUS_STYLE[status]}`}>
                            {t(`teacher.attendance.${status}`)}
                          </span>
                        </label>
                      ))}
                    </div>
                  </li>
                ))}
              </ul>
            </ActionForm>
          )}
        </Card>
      </div>

      <Card title={t("teacher.attendance.recent")} tone="secondary">
        {recent.length === 0 ? (
          <p className="text-sm text-muted">{t("teacher.attendance.noRecent")}</p>
        ) : (
          <ul className="space-y-1 text-sm">
            {recent.map((r) => (
              <li key={r.lesson_date}>
                <Link
                  href={`${base}?date=${r.lesson_date}`}
                  className={`flex items-center justify-between rounded-lg px-2 py-1.5 hover:bg-surface ${r.lesson_date === date ? "bg-surface font-medium text-secondary shadow-sm" : ""}`}
                >
                  <span className="min-w-0">
                    <span className="block">{r.lesson_date}</span>
                    {r.topic && <span className="block truncate text-xs text-muted">{r.topic}</span>}
                  </span>
                  <span className="flex shrink-0 gap-1 text-xs font-medium">
                    <span className="text-success">{r.present}</span>/
                    <span className="text-accent">{r.late}</span>/
                    <span className="text-danger">{r.absent}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
