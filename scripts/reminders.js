// Usage: npm run reminders
// Sends today's payment reminders now (the server also does this every hour).
// Handy for a cron job when the server sleeps, or to test.
import { initDb } from "../src/lib/db/index.js";
import { sendPaymentReminders } from "../src/lib/reminders.js";

const db = initDb();
const sent = await sendPaymentReminders({ hour: 12 });
console.log(`[reminders] ${sent} payment reminders sent or refreshed.`);
db.close();
