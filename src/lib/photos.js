import "server-only";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { getDb } from "@/lib/db";

// Profile photos live on disk in UPLOADS_DIR (default data/uploads/photos).
// The database keeps only the file name. Files are served by /avatar/[id].
const PHOTOS_DIR = path.resolve(
  /*turbopackIgnore: true*/ process.cwd(),
  process.env.UPLOADS_DIR || "data/uploads",
  "photos",
);

export const MAX_PHOTO_BYTES = 2 * 1024 * 1024;

// Detect the real type from the first bytes, not from the file name.
export function detectType(buf) {
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return { ext: "jpg", mime: "image/jpeg" };
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return { ext: "png", mime: "image/png" };
  }
  if (buf.subarray(0, 4).toString() === "RIFF" && buf.subarray(8, 12).toString() === "WEBP") {
    return { ext: "webp", mime: "image/webp" };
  }
  return null;
}

const MIME_BY_EXT = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };

// Saves a new photo for the user and deletes the old one.
// Returns an i18n error key, or null on success.
export async function savePhoto(userId, file) {
  if (!file || typeof file === "string" || file.size === 0) return "profile.errors.photoMissing";
  if (file.size > MAX_PHOTO_BYTES) return "profile.errors.photoSize";

  const buf = Buffer.from(await file.arrayBuffer());
  const type = detectType(buf);
  if (!type) return "profile.errors.photoType";

  fs.mkdirSync(PHOTOS_DIR, { recursive: true });
  const name = `${userId}-${crypto.randomBytes(6).toString("hex")}.${type.ext}`;
  fs.writeFileSync(path.join(PHOTOS_DIR, name), buf);

  const old = setPhotoPath(userId, name);
  if (old) removeFile(old);
  return null;
}

export function deletePhoto(userId) {
  const old = setPhotoPath(userId, null);
  if (old) removeFile(old);
}

// Reads the photo of a user for /avatar/[id], or null.
export function readPhoto(userId) {
  const name = getDb().prepare("SELECT photo_path FROM users WHERE id = ?").pluck().get(userId);
  if (!name) return null;
  const file = path.join(PHOTOS_DIR, path.basename(name));
  if (!fs.existsSync(file)) return null;
  return { data: fs.readFileSync(file), mime: MIME_BY_EXT[path.extname(name).slice(1)] ?? "application/octet-stream" };
}

function setPhotoPath(userId, name) {
  const db = getDb();
  const old = db.prepare("SELECT photo_path FROM users WHERE id = ?").pluck().get(userId);
  db.prepare("UPDATE users SET photo_path = ? WHERE id = ?").run(name, userId);
  return old;
}

function removeFile(name) {
  fs.rmSync(path.join(PHOTOS_DIR, path.basename(name)), { force: true });
}
