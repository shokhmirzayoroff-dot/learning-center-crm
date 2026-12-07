// Usage: npm run db:init
// Creates the database file, applies migrations and creates the super_admin.
import { initDb } from "../src/lib/db/index.js";

const db = initDb();
const tables = db
  .prepare(
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name",
  )
  .pluck()
  .all();

console.log(`[db] Ready. Tables: ${tables.join(", ")}`);
db.close();
