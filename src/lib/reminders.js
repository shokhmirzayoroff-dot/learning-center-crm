// Payment reminders: the app itself reminds students who have not paid.
// Plain module (no "server-only"): used by the server timer (src/instrumentation.js)
// and by `npm run reminders`.
//
// Every day from the 1st of the month, each student gets one reminder per unpaid
// group: "pay by the 5th" during the payment window, "overdue" after it. The same
// notice is refreshed (shown as new again) once a day instead of piling up, and it
// is removed when the month is marked paid. The previous month is reminded too while
// it is unpaid. Each new or refreshed reminder is also sent as a push message.
import { getDb } from "./db/index.js";
import { currentMonth, shiftMonth, today } from "./dates.js";
import { dueDate } from "./due.js";
import { pushNotice } from "./push.js";
import { activeParentIds, parentNoticeRef } from "./parents.js";

export const REMINDER_KIND = "payment_reminder";
// Reminders are not sent before this local hour (no notices at night).
const FIRST_HOUR = 9;

// Unpaid group memberships of active students for a month (no record, a record
// marked "debt", or a partial payment with money still owed), only for students
// who had joined by then, in groups running that month. amount = what is still to pay.
const UNPAID_SQL = `
  SELECT gs.student_id, u.full_name AS student_name, gs.group_id, g.name AS group_name,
         CASE WHEN p.status = 'partial' THEN MAX(g.monthly_fee - gs.discount, 0) - p.amount
              ELSE COALESCE(p.amount, MAX(g.monthly_fee - gs.discount, 0)) END AS amount
  FROM group_students gs
  JOIN users u ON u.id = gs.student_id AND u.is_active = 1
  JOIN groups g ON g.id = gs.group_id
  LEFT JOIN payments p ON p.student_id = gs.student_id AND p.group_id = gs.group_id AND p.month = ?
  WHERE (p.id IS NULL OR p.status = 'debt' OR (p.status = 'partial' AND p.amount < MAX(g.monthly_fee - gs.discount, 0))) AND gs.joined_at <= ? AND MAX(g.monthly_fee - gs.discount, 0) > 0
    AND (g.start_date IS NULL OR substr(g.start_date, 1, 7) <= ?) AND (g.end_date IS NULL OR substr(g.end_date, 1, 7) >= ?)`;

// Creates or refreshes today's reminders. Safe to call many times a day:
// a notice already refreshed today is left alone. Resolves to how many were sent
// (after their push messages went out).
export async function sendPaymentReminders({ date = today(), hour = localHour() } = {}) {
  if (hour < FIRST_HOUR) return 0;
  const db = getDb();
  const upsert = db.prepare(
    `INSERT INTO notifications (user_id, kind, ref, data) VALUES (?, ?, ?, ?)
     ON CONFLICT (user_id, kind, ref) DO UPDATE
       SET data = excluded.data, created_at = datetime('now'), read_at = NULL
       WHERE json_extract(notifications.data, '$.sent') IS NOT json_extract(excluded.data, '$.sent')`,
  );
  const month = date.slice(0, 7);
  const toPush = [];
  db.transaction(() => {
    for (const m of [shiftMonth(month, -1), month]) {
      const due = dueDate(m);
      const overdue = date > due;
      for (const r of db.prepare(UNPAID_SQL).all(m, `${m}-31`, m, m)) {
        const data = { month: m, group: r.group_name, amount: r.amount, due, overdue, sent: date };
        const ref = `${r.group_id}:${m}`;
        if (upsert.run(r.student_id, REMINDER_KIND, ref, JSON.stringify(data)).changes) {
          toPush.push([r.student_id, { kind: REMINDER_KIND, ref, data }]);
        }
        // The same reminder for the student's parents, with the child's name.
        for (const parentId of activeParentIds(r.student_id)) {
          const copy = { ...data, child: r.student_name };
          const parentRef = parentNoticeRef(ref, r.student_id);
          if (upsert.run(parentId, REMINDER_KIND, parentRef, JSON.stringify(copy)).changes) {
            toPush.push([parentId, { kind: REMINDER_KIND, ref: parentRef, data: copy }]);
          }
        }
      }
    }
  })();
  // A few at a time, so a big center doesn't open hundreds of connections at once.
  for (let i = 0; i < toPush.length; i += 10) {
    await Promise.all(toPush.slice(i, i + 10).map(([userId, notice]) => pushNotice(userId, notice)));
  }
  return toPush.length;
}

// The month is paid: its reminder (and the parents' copies) is no longer needed.
export function clearPaymentReminder(studentId, groupId, month) {
  getDb()
    .prepare("DELETE FROM notifications WHERE kind = ? AND ((user_id = ? AND ref = ?) OR ref = ?)")
    .run(REMINDER_KIND, studentId, `${groupId}:${month}`, parentNoticeRef(`${groupId}:${month}`, studentId));
}

// Part of the month was paid: today's reminder (if any) shows the rest from now on.
export function setReminderAmount(studentId, groupId, month, amount) {
  getDb()
    .prepare(
      `UPDATE notifications SET data = json_set(data, '$.amount', CAST(? AS INTEGER))
       WHERE kind = ? AND ((user_id = ? AND ref = ?) OR ref = ?)`,
    )
    .run(amount, REMINDER_KIND, studentId, `${groupId}:${month}`, parentNoticeRef(`${groupId}:${month}`, studentId));
}

function localHour() {
  return Number(
    new Intl.DateTimeFormat("en-GB", { timeZone: process.env.APP_TIMEZONE || "Asia/Tashkent", hour: "2-digit", hourCycle: "h23" })
      .format(new Date()),
  );
}

// Runs sendPaymentReminders now and then every hour while the server is up.
export function startReminderTimer() {
  if (globalThis.__crmReminderTimer) return;
  let running = false;
  const run = async () => {
    if (running) return;
    running = true;
    try {
      const sent = await sendPaymentReminders();
      if (sent) console.log(`[reminders] ${currentMonth()}: ${sent} payment reminders sent.`);
    } catch (error) {
      console.error("[reminders]", error);
    } finally {
      running = false;
    }
  };
  run();
  globalThis.__crmReminderTimer = setInterval(run, 60 * 60 * 1000);
  globalThis.__crmReminderTimer.unref?.();
}
