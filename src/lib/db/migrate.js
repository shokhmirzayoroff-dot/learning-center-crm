import fs from "node:fs";
import path from "node:path";

const MIGRATIONS_DIR = path.join(/*turbopackIgnore: true*/ process.cwd(), "db", "migrations");

// Applies every db/migrations/*.sql file that has not been applied yet,
// in file-name order. Each file runs inside its own transaction.
// To change the schema later, add a new file such as 002_exercises.sql.
export function runMigrations(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      name       TEXT PRIMARY KEY,
      applied_at TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `);

  const applied = new Set(
    db.prepare("SELECT name FROM schema_migrations").pluck().all(),
  );

  const files = fs
    .readdirSync(MIGRATIONS_DIR)
    .filter((file) => file.endsWith(".sql"))
    .sort();

  const newlyApplied = [];

  for (const file of files) {
    if (applied.has(file)) continue;

    const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), "utf8");
    // A file that starts with "-- foreign_keys: off" rebuilds a table: SQLite's
    // documented way is to switch foreign keys off around the transaction and
    // check them before committing.
    const rebuild = sql.startsWith("-- foreign_keys: off");
    if (rebuild) db.pragma("foreign_keys = OFF");
    try {
      db.transaction(() => {
        db.exec(sql);
        if (rebuild && db.pragma("foreign_key_check").length > 0) throw new Error(`${file}: foreign key check failed`);
        db.prepare("INSERT INTO schema_migrations (name) VALUES (?)").run(file);
      })();
    } finally {
      if (rebuild) db.pragma("foreign_keys = ON");
    }
    newlyApplied.push(file);
  }

  return newlyApplied;
}
