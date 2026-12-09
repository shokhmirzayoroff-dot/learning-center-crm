// Runs once when the Next.js server starts.
// Initializes the database so the super_admin exists on first run,
// and starts the hourly payment reminders.
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { initDb } = await import("./lib/db/index.js");
    initDb();
    // Payment reminders for students who have not paid (checked every hour).
    const { startReminderTimer } = await import("./lib/reminders.js");
    startReminderTimer();
  }
}
