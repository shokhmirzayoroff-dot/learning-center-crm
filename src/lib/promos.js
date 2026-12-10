import "server-only";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { getDb } from "@/lib/db";
import { detectType, MAX_PHOTO_BYTES } from "@/lib/photos";
import { localDateTime, today } from "@/lib/dates";
import { createLead } from "@/lib/leads";
import { getGroupSchedule } from "@/lib/groups";
import { cut } from "@/lib/format";

// Banners (promos) and events / free lessons: made by staff, shown on student
// and parent homes, events also on the public site.

export const PROMO_KINDS = ["ad", "new_group", "offer"];
export const PROMO_THEMES = ["indigo", "teal", "amber", "rose", "violet"];
export const PROMO_ARTS = ["spark", "book", "trophy", "gift", "megaphone", "star", "rocket", "globe"];
export const EVENT_KINDS = ["free_lesson", "event"];

// ---- Pictures (UPLOADS_DIR/promos), served publicly by /promo-image/[name] ----

const IMAGES_DIR = path.resolve(/*turbopackIgnore: true*/ process.cwd(), process.env.UPLOADS_DIR || "data/uploads", "promos");
const IMAGE_NAME = /^[a-z0-9]+-[a-f0-9]{12}\.(jpg|png|webp)$/;
const MIME_BY_EXT = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };

// Reads an uploaded picture: { none } when no file, { errorKey } or { buf, ext }.
export async function readImage(file) {
  if (!file || typeof file === "string" || file.size === 0) return { none: true };
  if (file.size > MAX_PHOTO_BYTES) return { errorKey: "profile.errors.photoSize" };
  const buf = Buffer.from(await file.arrayBuffer());
  const type = detectType(buf);
  if (!type) return { errorKey: "profile.errors.photoType" };
  return { buf, ext: type.ext };
}

export function storeImage(prefix, image) {
  fs.mkdirSync(IMAGES_DIR, { recursive: true });
  const name = `${prefix}-${crypto.randomBytes(6).toString("hex")}.${image.ext}`;
  fs.writeFileSync(path.join(IMAGES_DIR, name), image.buf);
  return name;
}

export function removeImage(name) {
  if (name && IMAGE_NAME.test(name)) fs.rmSync(path.join(IMAGES_DIR, name), { force: true });
}

export function readImageFile(name) {
  if (!IMAGE_NAME.test(String(name))) return null;
  const file = path.join(IMAGES_DIR, name);
  if (!fs.existsSync(file)) return null;
  return { data: fs.readFileSync(file), mime: MIME_BY_EXT[path.extname(name).slice(1)] };
}

// Local 'YYYY-MM-DD HH:MM' of now.
export function nowLocal() {
  return localDateTime(new Date().toISOString().slice(0, 19).replace("T", " "));
}

// ---- Promos ----

const PROMO_SELECT = `
  SELECT p.*, g.name AS group_name, g.monthly_fee AS group_fee, g.start_date AS group_start, g.room AS group_room,
         t.full_name AS group_teacher,
         (SELECT COUNT(*) FROM promo_interests i WHERE i.promo_id = p.id) AS interest_count
  FROM promos p
  LEFT JOIN groups g ON g.id = p.group_id
  LEFT JOIN users t ON t.id = g.teacher_id`;

export function listPromos() {
  return getDb().prepare(`${PROMO_SELECT} ORDER BY p.is_active DESC, p.sort, p.id DESC`).all();
}

export function getPromo(id) {
  return getDb().prepare(`${PROMO_SELECT} WHERE p.id = ?`).get(id);
}

// Banners to show now (active, within their dates), with group details and
// whether this user already tapped "I'm interested".
export function activePromos(userId) {
  const now = today();
  const rows = getDb()
    .prepare(
      `SELECT * FROM (${PROMO_SELECT}) p
       WHERE p.is_active = 1 AND (p.starts_on IS NULL OR p.starts_on <= ?) AND (p.ends_on IS NULL OR p.ends_on >= ?)
       ORDER BY p.sort, p.id DESC LIMIT 8`,
    )
    .all(now, now);
  const mine = new Set(
    getDb().prepare("SELECT promo_id FROM promo_interests WHERE user_id = ?").pluck().all(userId ?? 0),
  );
  return rows.map((p) => ({
    ...p,
    interested: mine.has(p.id),
    schedule: p.kind === "new_group" && p.group_id ? getGroupSchedule(p.group_id) : [],
  }));
}

export function savePromo(id, v, userId) {
  const db = getDb();
  const cols = [v.kind, v.title, v.subtitle, v.theme, v.art, v.group_id, v.link_url, v.link_label, v.starts_on, v.ends_on, v.sort, v.is_active];
  if (id) {
    db.prepare(
      `UPDATE promos SET kind = ?, title = ?, subtitle = ?, theme = ?, art = ?, group_id = ?, link_url = ?, link_label = ?,
              starts_on = ?, ends_on = ?, sort = ?, is_active = ? WHERE id = ?`,
    ).run(...cols, id);
    return id;
  }
  return db
    .prepare(
      `INSERT INTO promos (kind, title, subtitle, theme, art, group_id, link_url, link_label, starts_on, ends_on, sort, is_active, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(...cols, userId).lastInsertRowid;
}

export function setPromoImage(id, name) {
  const db = getDb();
  const old = db.prepare("SELECT image_path FROM promos WHERE id = ?").pluck().get(id);
  db.prepare("UPDATE promos SET image_path = ? WHERE id = ?").run(name, id);
  if (old && old !== name) removeImage(old);
}

export function deletePromo(id) {
  const old = getDb().prepare("SELECT image_path FROM promos WHERE id = ?").pluck().get(id);
  getDb().prepare("DELETE FROM promos WHERE id = ?").run(id);
  removeImage(old);
}

// Contact details of an app user (the session user carries only the basics).
function contactOf(userId) {
  const u = getDb().prepare("SELECT full_name, username, phone, father_phone, mother_phone FROM users WHERE id = ?").get(userId);
  return { ...u, phone: u.phone || u.father_phone || u.mother_phone || "" };
}

// "I'm interested" on a new-group banner: once per user; becomes a lead for staff.
// Returns false when the user had already tapped it.
export function addInterest(promo, user) {
  const db = getDb();
  return db.transaction(() => {
    if (db.prepare("SELECT 1 FROM promo_interests WHERE promo_id = ? AND user_id = ?").get(promo.id, user.id)) return false;
    const contact = contactOf(user.id);
    const leadId = createLead(
      {
        full_name: contact.full_name,
        phone: contact.phone,
        course: promo.group_name ?? promo.title,
        source: "app",
        status: "new",
        trial_date: null,
        group_id: promo.group_id,
        note: cut(`@${contact.username}: ${promo.title}`, 500),
      },
      null,
    );
    db.prepare("INSERT INTO promo_interests (promo_id, user_id, lead_id) VALUES (?, ?, ?)").run(promo.id, user.id, leadId);
    return true;
  })();
}

// ---- Events ----

const EVENT_SELECT = `
  SELECT e.*, (SELECT COUNT(*) FROM event_signups s WHERE s.event_id = e.id) AS signup_count
  FROM events e`;

// upcoming = not started yet; past = the rest (newest first).
export function listEvents(which = "upcoming") {
  const now = nowLocal();
  return which === "past"
    ? getDb().prepare(`${EVENT_SELECT} WHERE e.starts_at < ? ORDER BY e.starts_at DESC LIMIT 50`).all(now)
    : getDb().prepare(`${EVENT_SELECT} WHERE e.starts_at >= ? ORDER BY e.starts_at`).all(now);
}

export function getEvent(id) {
  return getDb().prepare(`${EVENT_SELECT} WHERE e.id = ?`).get(id);
}

// Upcoming active events for a home screen (or the public site with publicOnly),
// with "going" for this user.
export function upcomingEvents({ userId = null, publicOnly = false, limit = 10 } = {}) {
  const rows = getDb()
    .prepare(
      `${EVENT_SELECT} WHERE e.is_active = 1 AND e.starts_at >= ? ${publicOnly ? "AND e.is_public = 1" : ""}
       ORDER BY e.starts_at LIMIT ?`,
    )
    .all(nowLocal(), limit);
  const mine = new Set(
    userId ? getDb().prepare("SELECT event_id FROM event_signups WHERE user_id = ?").pluck().all(userId) : [],
  );
  return rows.map((e) => ({ ...e, going: mine.has(e.id), full: e.capacity != null && e.signup_count >= e.capacity }));
}

export function saveEvent(id, v, userId) {
  const db = getDb();
  const cols = [v.kind, v.title, v.description, v.starts_at, v.place, v.capacity, v.is_public, v.is_active];
  if (id) {
    db.prepare(
      `UPDATE events SET kind = ?, title = ?, description = ?, starts_at = ?, place = ?, capacity = ?, is_public = ?, is_active = ?
       WHERE id = ?`,
    ).run(...cols, id);
    return id;
  }
  return db
    .prepare(
      `INSERT INTO events (kind, title, description, starts_at, place, capacity, is_public, is_active, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(...cols, userId).lastInsertRowid;
}

export function setEventImage(id, name) {
  const db = getDb();
  const old = db.prepare("SELECT image_path FROM events WHERE id = ?").pluck().get(id);
  db.prepare("UPDATE events SET image_path = ? WHERE id = ?").run(name, id);
  if (old && old !== name) removeImage(old);
}

export function deleteEvent(id) {
  const old = getDb().prepare("SELECT image_path FROM events WHERE id = ?").pluck().get(id);
  getDb().prepare("DELETE FROM events WHERE id = ?").run(id);
  removeImage(old);
}

export function eventSignups(eventId) {
  return getDb()
    .prepare(
      `SELECT s.*, u.username, u.role FROM event_signups s LEFT JOIN users u ON u.id = s.user_id
       WHERE s.event_id = ? ORDER BY s.created_at, s.id`,
    )
    .all(eventId);
}

// An app user says "I'm going" (or takes it back). Returns an i18n error key or null.
export function toggleSignup(event, user) {
  const db = getDb();
  const existing = db.prepare("SELECT id FROM event_signups WHERE event_id = ? AND user_id = ?").get(event.id, user.id);
  if (existing) {
    db.prepare("DELETE FROM event_signups WHERE id = ?").run(existing.id);
    return null;
  }
  if (!event.is_active || event.starts_at < nowLocal()) return "events.errors.closed";
  if (event.capacity != null && event.signup_count >= event.capacity) return "events.errors.full";
  const contact = contactOf(user.id);
  db.prepare("INSERT INTO event_signups (event_id, user_id, full_name, phone) VALUES (?, ?, ?, ?)").run(
    event.id, user.id, contact.full_name, contact.phone || null,
  );
  return null;
}

// A visitor of the public site signs up with name + phone: also a lead for staff.
export function publicSignup(event, { full_name, phone }) {
  if (!event.is_active || !event.is_public || event.starts_at < nowLocal()) return "events.errors.closed";
  if (event.capacity != null && event.signup_count >= event.capacity) return "events.errors.full";
  const db = getDb();
  if (db.prepare("SELECT 1 FROM event_signups WHERE event_id = ? AND phone = ?").get(event.id, phone)) return null;
  db.transaction(() => {
    const leadId = createLead(
      {
        full_name, phone, course: event.title, source: "website",
        status: event.kind === "free_lesson" ? "trial" : "new",
        trial_date: event.kind === "free_lesson" ? event.starts_at.slice(0, 10) : null,
        group_id: null, note: cut(event.title, 500),
      },
      null,
    );
    db.prepare("INSERT INTO event_signups (event_id, full_name, phone, lead_id) VALUES (?, ?, ?, ?)").run(event.id, full_name, phone, leadId);
  })();
  return null;
}
