import "server-only";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { detectType } from "@/lib/photos";
import { cut } from "@/lib/format";

// Files teachers attach to homeworks: PDF, pictures and Office documents, up to 5 MB.
const DIR = path.resolve(/*turbopackIgnore: true*/ process.cwd(), process.env.UPLOADS_DIR || "data/uploads", "homeworks");
export const MAX_HOMEWORK_FILE_BYTES = 5 * 1024 * 1024;

const MIME_BY_EXT = {
  pdf: "application/pdf",
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
};
export const HOMEWORK_FILE_ACCEPT = ".pdf,.jpg,.jpeg,.png,.webp,.docx,.xlsx,.pptx";

// The real type from the first bytes; Office files are zip files, so their name decides which one.
function fileType(buf, name) {
  const image = detectType(buf);
  if (image) return image.ext;
  if (buf.subarray(0, 5).toString() === "%PDF-") return "pdf";
  const ext = path.extname(name).slice(1).toLowerCase();
  if (buf[0] === 0x50 && buf[1] === 0x4b && buf[2] === 0x03 && buf[3] === 0x04 && ["docx", "xlsx", "pptx"].includes(ext)) return ext;
  return null;
}

// Checks an uploaded file. Returns { buf, ext, name } / { none: true } / { errorKey }.
export async function readHomeworkFile(file) {
  if (!file || typeof file === "string" || file.size === 0) return { none: true };
  if (file.size > MAX_HOMEWORK_FILE_BYTES) return { errorKey: "teacher.errors.fileSize" };
  const buf = Buffer.from(await file.arrayBuffer());
  const ext = fileType(buf, file.name ?? "");
  if (!ext) return { errorKey: "teacher.errors.fileType" };
  const name = cut(path.basename(String(file.name || `file.${ext}`)), 120);
  return { buf, ext, name };
}

// Writes the file and returns its stored name.
export function storeHomeworkFile(groupId, upload) {
  fs.mkdirSync(DIR, { recursive: true });
  const stored = `${groupId}-${crypto.randomBytes(8).toString("hex")}.${upload.ext}`;
  fs.writeFileSync(path.join(DIR, stored), upload.buf);
  return stored;
}

export function removeHomeworkFile(stored) {
  if (!stored) return;
  fs.rmSync(path.join(DIR, path.basename(stored)), { force: true });
}

export function readStoredHomeworkFile(stored) {
  if (!stored) return null;
  const file = path.join(DIR, path.basename(stored));
  if (!fs.existsSync(file)) return null;
  return { data: fs.readFileSync(file), mime: MIME_BY_EXT[path.extname(stored).slice(1)] ?? "application/octet-stream" };
}
