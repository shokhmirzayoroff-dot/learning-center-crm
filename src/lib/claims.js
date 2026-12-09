import "server-only";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { getDb } from "@/lib/db";
import { detectType, MAX_PHOTO_BYTES } from "@/lib/photos";
import { getPayment } from "@/lib/payments";
import { notify } from "@/lib/notifications";
import { recordPayment } from "@/lib/payment-record";
import { localDateTime, shiftMonth } from "@/lib/dates";

// Online payments reported by students (payment_claims). Staff confirm or reject.
const RECEIPTS_DIR = path.resolve(/*turbopackIgnore: true*/ process.cwd(), process.env.UPLOADS_DIR || "data/uploads", "receipts");
const MIME_BY_EXT = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };
export const STAFF_NOTICE = "payment_claim";

// Checks the optional receipt picture. Returns { buf, ext } / { none: true } / { errorKey }.
export async function readReceipt(file) {
  if (!file || typeof file === "string" || file.size === 0) return { none: true };
  if (file.size > MAX_PHOTO_BYTES) return { errorKey: "profile.errors.photoSize" };
  const buf = Buffer.from(await file.arrayBuffer());
  const type = detectType(buf);
  if (!type) return { errorKey: "profile.errors.photoType" };
  return { buf, ext: type.ext };
}

const SELECT = `
  SELECT c.*, u.full_name, u.photo_path, u.phone, g.name AS group_name,
         MAX(g.monthly_fee - COALESCE(gs.discount, 0), 0) AS monthly_fee, d.full_name AS decided_by_name
  FROM payment_claims c
  JOIN users u ON u.id = c.student_id
  JOIN groups g ON g.id = c.group_id
  LEFT JOIN group_students gs ON gs.group_id = c.group_id AND gs.student_id = c.student_id
  LEFT JOIN users d ON d.id = c.decided_by`;

// The months one claim covers: [month, month + 1, ...].
export function claimMonths(claim) {
  return Array.from({ length: claim.months ?? 1 }, (_, i) => shiftMonth(claim.month, i));
}

// "2026-12" or "2026-12 – 2027-02".
export function claimMonthLabel(claim) {
  const list = claimMonths(claim);
  return list.length === 1 ? list[0] : `${list[0]} – ${list.at(-1)}`;
}

// For each month: { month, fee, paid (already received), owed }.
export function monthsOwed(studentId, groupId, months, fee) {
  return months.map((month) => {
    const p = getPayment({ student_id: studentId, group_id: groupId, month });
    const paid = p?.status === "paid" ? fee : p?.status === "partial" ? p.amount : 0;
    return { month, fee, paid, owed: Math.max(fee - paid, 0) };
  });
}

// A pending claim of the same student and group that covers any of these months.
export function hasPendingClaim(studentId, groupId, months) {
  const pending = getDb()
    .prepare("SELECT month, months FROM payment_claims WHERE student_id = ? AND group_id = ? AND status = 'pending'")
    .all(studentId, groupId);
  return pending.some((c) => claimMonths(c).some((m) => months.includes(m)));
}

export function createClaim({ studentId, groupId, month, months = 1, amount, method, note, receipt }, target) {
  let fileName = null;
  if (receipt?.buf) {
    fs.mkdirSync(RECEIPTS_DIR, { recursive: true });
    fileName = `${studentId}-${crypto.randomBytes(8).toString("hex")}.${receipt.ext}`;
    fs.writeFileSync(path.join(/*turbopackIgnore: true*/ RECEIPTS_DIR, fileName), receipt.buf);
  }
  const db = getDb();
  const id = db
    .prepare(
      `INSERT INTO payment_claims (student_id, group_id, month, months, amount, method, note, receipt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(studentId, groupId, month, months, amount, method, note, fileName).lastInsertRowid;
  const staff = db.prepare("SELECT id FROM users WHERE role IN ('admin', 'super_admin') AND is_active = 1").pluck().all();
  const data = { student: target.full_name, group: target.group_name, month: claimMonthLabel({ month, months }), amount, method };
  for (const userId of staff) notify(userId, STAFF_NOTICE, String(id), { data });
  return id;
}

export function getClaim(id) {
  return getDb().prepare(`${SELECT} WHERE c.id = ?`).get(id);
}

export function listClaims(status, limit = -1) {
  return getDb()
    .prepare(`${SELECT} WHERE c.status = ? ORDER BY ${status === "pending" ? "c.created_at" : "c.decided_at DESC, c.id"} DESC LIMIT ?`)
    .all(status, limit);
}

export function studentClaims(studentId, limit = 20) {
  return getDb().prepare(`${SELECT} WHERE c.student_id = ? ORDER BY c.created_at DESC, c.id DESC LIMIT ?`).all(studentId, limit);
}

export function pendingClaimCount() {
  return getDb().prepare("SELECT COUNT(*) FROM payment_claims WHERE status = 'pending'").pluck().get();
}

// The staff notices for a claim are done once someone decided.
function closeStaffNotices(claimId) {
  getDb().prepare("DELETE FROM notifications WHERE kind = ? AND ref = ?").run(STAFF_NOTICE, String(claimId));
}

// Adds the claimed amount to what is already recorded for that month:
// the month becomes paid when it reaches the fee, partly paid otherwise.
// The student gets the usual "payment received" / "part payment" notice.
// Spreads the claimed money over its months in order: each month gets what it
// still owes (paid, or partial for the last bit). Returns "paid" when every
// month of the claim ends up paid, else "partial".
export function confirmClaim(claim, staffId) {
  const db = getDb();
  return db.transaction(() => {
    let rest = claim.amount;
    let allPaid = true;
    for (const m of monthsOwed(claim.student_id, claim.group_id, claimMonths(claim), claim.monthly_fee)) {
      const take = Math.min(rest, m.owed);
      rest -= take;
      if (take > 0) {
        const before = getPayment({ student_id: claim.student_id, group_id: claim.group_id, month: m.month });
        const total = m.paid + take;
        recordPayment(
          {
            student_id: claim.student_id,
            group_id: claim.group_id,
            month: m.month,
            amount: total,
            status: total >= claim.monthly_fee ? "paid" : "partial",
            paid_at: localDateTime(claim.created_at).slice(0, 10), // the day the student paid (local time)
            method: claim.method,
            note: before?.note ?? claim.note,
          },
          { full_name: claim.full_name, group_name: claim.group_name, monthly_fee: claim.monthly_fee },
        );
      }
      if (m.paid + take < claim.monthly_fee) allPaid = false;
    }
    db.prepare("UPDATE payment_claims SET status = 'confirmed', decided_by = ?, decided_at = datetime('now') WHERE id = ?").run(staffId, claim.id);
    closeStaffNotices(claim.id);
    return allPaid ? "paid" : "partial";
  })();
}

export function rejectClaim(claim, staffId, reason) {
  const db = getDb();
  db.transaction(() => {
    db.prepare(
      "UPDATE payment_claims SET status = 'rejected', reason = ?, decided_by = ?, decided_at = datetime('now') WHERE id = ?",
    ).run(reason, staffId, claim.id);
    closeStaffNotices(claim.id);
    notify(claim.student_id, "claim_rejected", String(claim.id), {
      data: { group: claim.group_name, month: claimMonthLabel(claim), amount: claim.amount, reason },
    });
  })();
}

// The picture for /receipt/[id], or null.
export function readReceiptFile(name) {
  if (!name) return null;
  const file = path.join(RECEIPTS_DIR, path.basename(name));
  if (!fs.existsSync(file)) return null;
  return { data: fs.readFileSync(file), mime: MIME_BY_EXT[path.extname(name).slice(1)] ?? "application/octet-stream" };
}
