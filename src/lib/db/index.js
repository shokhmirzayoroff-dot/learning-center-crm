import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { runMigrations } from "./migrate.js";
import { ensureSuperAdmin } from "./seed.js";

const SEED_MESSAGES = {
  missing_env:
    "[db] No super_admin exists. Set SUPER_ADMIN_USERNAME and SUPER_ADMIN_PASSWORD in .env.local and restart.",
  weak_password:
    "[db] SUPER_ADMIN_PASSWORD must be at least 8 characters. super_admin was not created.",
};

export function phoneKey(value) {
  const digits = String(value ?? "").replace(/\D/g, "");
  return digits.length >= 7 ? digits.slice(-9) : null;
}

function openDatabase() {
  const dbPath = path.resolve(
    /*turbopackIgnore: true*/
    process.cwd(),
    process.env.DATABASE_PATH || "data/crm.db",
  );
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });

  const db = new Database(dbPath);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  db.pragma("busy_timeout = 5000");
  // phone_key('+998 90 123-45-67') = '901234567': the last 9 digits, so the
  // same number written in different ways matches (parents <-> father_phone).
  db.function("phone_key", { deterministic: true }, phoneKey);
  return db;
}

// Opens the database, applies pending migrations and makes sure a
// super_admin exists. Safe to call many times: it only runs once per process.
export function initDb() {
  // Reuse one connection per process (also survives dev hot reloads).
  if (globalThis.__crmDb) return globalThis.__crmDb;

  const db = openDatabase();

  const applied = runMigrations(db);
  if (applied.length > 0) {
    console.log(`[db] Applied migrations: ${applied.join(", ")}`);
  }

  const seed = ensureSuperAdmin(db);
  if (seed.created) {
    console.log(`[db] Created super_admin "${seed.username}".`);
  } else if (SEED_MESSAGES[seed.reason]) {
    console.warn(SEED_MESSAGES[seed.reason]);
  }

  globalThis.__crmDb = db;
  return db;
}

export function getDb() {
  return initDb();
}
