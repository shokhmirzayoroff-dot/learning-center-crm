import "server-only";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { getDb } from "@/lib/db";
import { detectType, MAX_PHOTO_BYTES } from "@/lib/photos";
import { getPayment } from "@/lib/payments";
import { notify } from "@/lib/notifications";
import { recordPayment } from "@/lib/payment-record";
import { localDateTime } from "@/lib/dates";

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

export function hasPendingClaim(studentId, groupId, month) {
  return !!getDb()
    .prepare("SELECT 1 FROM payment_claims WHERE student_id = ? AND group_id = ? AND month = ? AND status = 'pending'")
    .get(studentId, groupId, month);
}

// Saves the claim (and its picture) and tells every active admin / super admin.
export function createClaim({ studentId, groupId, month, amount, method, note, receipt }, target) {
  let fileName = null;
  if (receipt?.buf) {
    fs.mkdirSync(RECEIPTS_DIR, { recursive: true });
    fileName = `${studentId}-${crypto.randomBytes(8).toString("hex")}.${receipt.ext}`;
    fs.writeFileSync(path.join(/*turbopackIgnore: true*/ RECEIPTS_DIR, fileName), receipt.buf);
  }
  const db = getDb();
  const id = db
    .prepare(
      `INSERT INTO payment_claims (student_id, group_id, month, amount, method, note, receipt)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(studentId, groupId, month, amount, method, note, fileName).lastInsertRowid;
  const staff = db.prepare("SELECT id FROM users WHERE role IN ('admin', 'super_admin') AND is_active = 1").pluck().all();
  const data = { student: target.full_name, group: target.group_name, month, amount, method };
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
export function confirmClaim(claim, staffId) {
  const db = getDb();
  return db.transaction(() => {
    const before = getPayment({ student_id: claim.student_id, group_id: claim.group_id, month: claim.month });
    const already = before && (before.status === "paid" || before.status === "partial") ? before.amount : 0;
    const total = already + claim.amount;
    const saved = recordPayment(
      {
        student_id: claim.student_id,
        group_id: claim.group_id,
        month: claim.month,
        amount: total,
        status: total >= claim.monthly_fee ? "paid" : "partial",
        paid_at: localDateTime(claim.created_at).slice(0, 10), // the day the student paid (local time)
        method: claim.method,
        note: before?.note ?? claim.note,
      },
      { full_name: claim.full_name, group_name: claim.group_name, monthly_fee: claim.monthly_fee },
    );
    db.prepare("UPDATE payment_claims SET status = 'confirmed', decided_by = ?, decided_at = datetime('now') WHERE id = ?").run(staffId, claim.id);
    closeStaffNotices(claim.id);
    return saved;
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
      data: { group: claim.group_name, month: claim.month, amount: claim.amount, reason },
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
