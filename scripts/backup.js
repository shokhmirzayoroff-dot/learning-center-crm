// Usage: npm run backup
// Saves a database backup now (data/backups/crm-YYYY-MM-DD.db), keeps the last 30.
// The server also does this once a day by itself.
import { initDb } from "../src/lib/db/index.js";
import { backupDir, createBackup } from "../src/lib/backup.js";

const db = initDb();
const name = await createBackup({ force: true });
console.log(`[backup] Saved ${name} in ${backupDir()}.`);
db.close();
