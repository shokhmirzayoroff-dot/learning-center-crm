// Database backups: one copy of the whole database per day, the last 30 are kept.
// Plain module (no "server-only"): used by the server timer and the backups page.
//
// Files: BACKUP_DIR (default: a "backups" folder next to the database file,
// e.g. data/backups/crm-2026-12-09.db). Each file is a complete SQLite database:
// to restore, stop the server and copy it over the database file (see README).
// Profile photos (UPLOADS_DIR) are separate files and are not in the backup.
// With BACKUP_S3_* set, each new backup is also uploaded to cloud storage.
import fs from "node:fs";
import path from "node:path";
import { getDb } from "./db/index.js";
import { today } from "./dates.js";
import { uploadAndRecord } from "./cloud-backup.js";

export const KEEP_BACKUPS = 30;
const NAME = /^crm-\d{4}-\d{2}-\d{2}\.db$/;

export function backupDir() {
  const dbPath = process.env.DATABASE_PATH || "data/crm.db";
  return path.resolve(
    /*turbopackIgnore: true*/ process.cwd(),
    process.env.BACKUP_DIR || path.join(path.dirname(dbPath), "backups"),
  );
}

// Backups, newest first: [{ name, date, size }].
export function listBackups() {
  const dir = backupDir();
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((name) => NAME.test(name))
    .sort()
    .reverse()
    .map((name) => ({ name, date: name.slice(4, 14), size: fs.statSync(path.join(dir, name)).size }));
}

// Full path of a backup file, or null for any name that is not one of ours.
export function backupPath(name) {
  if (!NAME.test(String(name))) return null;
  const file = path.join(backupDir(), name);
  return fs.existsSync(file) ? file : null;
}

// Copies the live database to crm-<today>.db (SQLite's online backup, safe while
// the app is running), then deletes the oldest copies beyond KEEP_BACKUPS.
// With force = false it does nothing when today's copy already exists.
export async function createBackup({ force = false } = {}) {
  const dir = backupDir();
  fs.mkdirSync(dir, { recursive: true });
  const name = `crm-${today()}.db`;
  const file = path.join(dir, name);
  if (!force && fs.existsSync(file)) return null;

  const temp = `${file}.part`;
  await getDb().backup(temp);
  fs.renameSync(temp, file);

  for (const old of listBackups().slice(KEEP_BACKUPS)) {
    fs.rmSync(path.join(dir, old.name), { force: true });
  }
  // Off-site copy when cloud storage is set up (see cloud-backup.js).
  await uploadAndRecord(dir, name);
  return name;
}

// Makes today's backup now (if missing) and checks again every hour.
export function startBackupTimer() {
  if (globalThis.__crmBackupTimer) return;
  let running = false;
  const run = async () => {
    if (running) return;
    running = true;
    try {
      const name = await createBackup();
      if (name) console.log(`[backup] Saved ${name}.`);
    } catch (error) {
      console.error("[backup]", error);
    } finally {
      running = false;
    }
  };
  run();
  globalThis.__crmBackupTimer = setInterval(run, 60 * 60 * 1000);
  globalThis.__crmBackupTimer.unref?.();
}
