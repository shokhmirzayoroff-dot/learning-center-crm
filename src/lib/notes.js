import "server-only";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { getDb } from "@/lib/db";
import { detectType } from "@/lib/photos";
import { cut } from "@/lib/format";

// Personal notes (like a phone's notes app). Every function takes the owner's
// id and only ever touches that user's rows: notes are private.

export const DELETED_DAYS = 30;
export const MAX_NOTE_HTML = 500_000; // characters of HTML (pictures are files, not inline)
export const MAX_NOTE_IMAGE = 5 * 1024 * 1024;
export const MAX_FOLDER_NAME = 50;
export const NOTE_SORTS = ["edited", "created", "title"];

// ---- HTML cleaning ----
// The editor sends its HTML; only these tags and attributes are kept, so a note
// can never carry scripts, styles, links or outside pictures.

const KEEP = new Set(["p", "div", "br", "h1", "h2", "h3", "ul", "ol", "li", "b", "strong", "i", "em", "u", "s", "strike", "hr", "img"]);
const VOID = new Set(["br", "hr", "img"]);
// Their content is dropped too, not only the tag.
const DROP_WITH_CONTENT = new Set(["script", "style", "template", "iframe", "object", "embed", "svg", "math", "noscript", "title", "textarea", "select"]);
const TOKEN = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][a-zA-Z0-9-]*)\b((?:[^>"']|"[^"]*"|'[^']*')*)>|([^<]+)|(<)/g;
const IMG_SRC = /^\/note-image\/(\d+)$/;

const attr = (attrs, name) => {
  const m = new RegExp(`(?:^|\\s)${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, "i").exec(attrs);
  return m ? (m[1] ?? m[2] ?? m[3]) : null;
};

export function cleanNoteHtml(html) {
  let out = "";
  let skip = 0; // inside a dropped element
  for (const m of String(html ?? "").matchAll(TOKEN)) {
    const [, closing, rawName, attrs = "", text, lone] = m;
    if (text != null || lone != null) {
      if (!skip) out += (text ?? "&lt;").replace(/>/g, "&gt;");
      continue;
    }
    if (!rawName) continue; // a comment
    const name = rawName.toLowerCase();
    if (DROP_WITH_CONTENT.has(name)) {
      if (closing) skip = Math.max(0, skip - 1);
      else if (!/\/\s*$/.test(attrs)) skip++;
      continue;
    }
    if (skip || !KEEP.has(name)) continue;
    if (closing) {
      if (!VOID.has(name)) out += `</${name}>`;
      continue;
    }
    if (name === "img") {
      const src = IMG_SRC.exec(attr(attrs, "src") ?? "");
      if (src) out += `<img src="/note-image/${src[1]}" alt="">`;
    } else if (name === "ul" && /(^|\s)checklist(\s|$)/.test(attr(attrs, "class") ?? "")) {
      out += '<ul class="checklist">';
    } else if (name === "li" && attr(attrs, "data-done") === "1") {
      out += '<li data-done="1">';
    } else {
      out += `<${name}>`;
    }
  }
  return out;
}

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'", nbsp: " " };

// Plain text of the cleaned HTML, one line per block (for the title, preview and search).
export function noteText(html) {
  return html
    .replace(/<(br|hr)>/g, "\n")
    .replace(/<\/(p|div|h1|h2|h3|li)>/g, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (_, e) => ENTITIES[e])
    .replace(/[ \t ]+/g, " ")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .join("\n");
}

// ---- Folders ----

export function listFolders(userId) {
  return getDb()
    .prepare(
      `SELECT f.id, f.name,
              (SELECT COUNT(*) FROM notes n WHERE n.folder_id = f.id AND n.deleted_at IS NULL AND (n.body_text != '' OR n.has_image = 1)) AS count
       FROM note_folders f WHERE f.user_id = ? ORDER BY f.name COLLATE NOCASE`,
    )
    .all(userId);
}

export function getFolder(userId, id) {
  return getDb().prepare("SELECT id, name FROM note_folders WHERE id = ? AND user_id = ?").get(id, userId);
}

export function folderCounts(userId) {
  return getDb()
    .prepare(
      `SELECT SUM(deleted_at IS NULL) AS all_count, SUM(deleted_at IS NOT NULL) AS deleted_count
       FROM notes WHERE user_id = ? AND (body_text != '' OR has_image = 1)`,
    )
    .get(userId);
}

export function createFolder(userId, name) {
  return Number(getDb().prepare("INSERT INTO note_folders (user_id, name) VALUES (?, ?)").run(userId, name).lastInsertRowid);
}

export function renameFolder(userId, id, name) {
  return getDb().prepare("UPDATE note_folders SET name = ? WHERE id = ? AND user_id = ?").run(name, id, userId).changes > 0;
}

// Like the phone app: the folder goes, its notes move to "Recently deleted".
export function deleteFolder(userId, id) {
  const db = getDb();
  db.transaction(() => {
    db.prepare("UPDATE notes SET deleted_at = datetime('now') WHERE folder_id = ? AND user_id = ? AND deleted_at IS NULL").run(id, userId);
    db.prepare("DELETE FROM note_folders WHERE id = ? AND user_id = ?").run(id, userId);
  })();
}

// ---- Notes ----

const LIST_FIELDS = "id, folder_id, title, preview, has_image, pinned, deleted_at, created_at, updated_at";

// which: "all" | "deleted" | a folder id. Empty notes (opened and left blank) are not listed.
export function listNotes(userId, { which = "all", q = "", sort = "edited" } = {}) {
  const where = ["user_id = @userId", "(body_text != '' OR has_image = 1)"];
  const params = { userId };
  if (which === "deleted") where.push("deleted_at IS NOT NULL");
  else where.push("deleted_at IS NULL");
  if (typeof which === "number") {
    where.push("folder_id = @folder");
    params.folder = which;
  }
  if (q) {
    where.push("(title LIKE @like OR body_text LIKE @like)");
    params.like = `%${q}%`;
  }
  const order = { edited: "updated_at DESC", created: "created_at DESC", title: "title COLLATE NOCASE ASC" }[sort] ?? "updated_at DESC";
  return getDb()
    .prepare(`SELECT ${LIST_FIELDS} FROM notes WHERE ${where.join(" AND ")} ORDER BY ${which === "deleted" ? "deleted_at DESC" : `pinned DESC, ${order}`}, id DESC LIMIT 1000`)
    .all(params);
}

export function getNote(userId, id) {
  return getDb().prepare("SELECT * FROM notes WHERE id = ? AND user_id = ?").get(id, userId);
}

export function createNote(userId, folderId = null) {
  return Number(getDb().prepare("INSERT INTO notes (user_id, folder_id) VALUES (?, ?)").run(userId, folderId).lastInsertRowid);
}

// Saves the editor's HTML; the first line becomes the title, the next one the preview.
export function saveNote(userId, id, html) {
  const clean = cleanNoteHtml(html);
  const text = noteText(clean);
  const [title = "", preview = ""] = text.split("\n");
  const hasImage = clean.includes("<img ") ? 1 : 0;
  const db = getDb();
  const changed = db
    .prepare(
      `UPDATE notes SET body_html = ?, body_text = ?, title = ?, preview = ?, has_image = ?, updated_at = datetime('now')
       WHERE id = ? AND user_id = ? AND deleted_at IS NULL AND body_html != ?`,
    )
    .run(clean, text, cut(title, 120), cut(preview, 160), hasImage, id, userId, clean).changes;
  if (changed) forgetUnusedImages(userId, id, clean);
  return changed > 0;
}

export function setPinned(userId, id, pinned) {
  getDb().prepare("UPDATE notes SET pinned = ? WHERE id = ? AND user_id = ?").run(pinned ? 1 : 0, id, userId);
}

export function moveNote(userId, id, folderId) {
  if (folderId && !getFolder(userId, folderId)) return false;
  return getDb().prepare("UPDATE notes SET folder_id = ? WHERE id = ? AND user_id = ?").run(folderId, id, userId).changes > 0;
}

export function trashNote(userId, id) {
  getDb().prepare("UPDATE notes SET deleted_at = datetime('now'), pinned = 0 WHERE id = ? AND user_id = ?").run(id, userId);
}

// Back from "Recently deleted"; its folder may be gone, then it lands in "All notes".
export function restoreNote(userId, id) {
  getDb()
    .prepare(
      `UPDATE notes SET deleted_at = NULL,
              folder_id = (SELECT id FROM note_folders WHERE id = notes.folder_id AND user_id = notes.user_id)
       WHERE id = ? AND user_id = ?`,
    )
    .run(id, userId);
}

// Removes notes for good, with their picture files.
function destroyNotes(userId, where, ...args) {
  const db = getDb();
  const ids = db.prepare(`SELECT id FROM notes WHERE user_id = ? AND ${where}`).pluck().all(userId, ...args);
  for (const id of ids) {
    for (const file of db.prepare("SELECT file_name FROM note_images WHERE note_id = ?").pluck().all(id)) removeImageFile(file);
    db.prepare("DELETE FROM notes WHERE id = ?").run(id);
  }
  return ids.length;
}

export const destroyNote = (userId, id) => destroyNotes(userId, "id = ? AND deleted_at IS NOT NULL", id);
export const emptyDeleted = (userId) => destroyNotes(userId, "deleted_at IS NOT NULL");

// Housekeeping when the list opens: notes deleted over 30 days ago, and notes
// that were opened and left empty (except the one just created).
export function tidyNotes(userId) {
  destroyNotes(userId, `deleted_at < datetime('now', '-${DELETED_DAYS} days')`);
  destroyNotes(userId, "body_text = '' AND has_image = 0 AND created_at < datetime('now', '-2 minutes')");
}

// ---- Pictures (UPLOADS_DIR/notes, served to the owner by /note-image/[id]) ----

const IMAGES_DIR = path.resolve(/*turbopackIgnore: true*/ process.cwd(), process.env.UPLOADS_DIR || "data/uploads", "notes");
const FILE_NAME = /^[0-9]+-[a-f0-9]{16}\.(jpg|png|webp)$/;
const MIME = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };

function removeImageFile(name) {
  if (FILE_NAME.test(name)) fs.rmSync(path.join(IMAGES_DIR, name), { force: true });
}

// { errorKey } or { id }.
export async function addNoteImage(userId, noteId, file) {
  if (!file || typeof file === "string" || file.size === 0) return { errorKey: "notes.errors.image" };
  if (file.size > MAX_NOTE_IMAGE) return { errorKey: "notes.errors.imageSize" };
  if (!getNote(userId, noteId)) return { errorKey: "notes.errors.notFound" };
  const buf = Buffer.from(await file.arrayBuffer());
  const type = detectType(buf);
  if (!type) return { errorKey: "notes.errors.image" };
  fs.mkdirSync(IMAGES_DIR, { recursive: true });
  const name = `${userId}-${crypto.randomBytes(8).toString("hex")}.${type.ext}`;
  fs.writeFileSync(path.join(IMAGES_DIR, name), buf);
  const id = getDb().prepare("INSERT INTO note_images (user_id, note_id, file_name) VALUES (?, ?, ?)").run(userId, noteId, name).lastInsertRowid;
  return { id: Number(id) };
}

export function readNoteImage(userId, id) {
  const row = getDb().prepare("SELECT file_name FROM note_images WHERE id = ? AND user_id = ?").get(id, userId);
  if (!row || !FILE_NAME.test(row.file_name)) return null;
  const file = path.join(IMAGES_DIR, row.file_name);
  if (!fs.existsSync(file)) return null;
  return { data: fs.readFileSync(file), mime: MIME[path.extname(row.file_name).slice(1)] };
}

// Pictures removed from a note's text are deleted, unless added in the last
// hour (an undo in the editor can still bring them back).
function forgetUnusedImages(userId, noteId, html) {
  const db = getDb();
  const used = new Set([...html.matchAll(/\/note-image\/(\d+)/g)].map((m) => Number(m[1])));
  const rows = db
    .prepare("SELECT id, file_name FROM note_images WHERE note_id = ? AND user_id = ? AND created_at < datetime('now', '-1 hour')")
    .all(noteId, userId);
  for (const r of rows) {
    if (used.has(r.id)) continue;
    removeImageFile(r.file_name);
    db.prepare("DELETE FROM note_images WHERE id = ?").run(r.id);
  }
}
