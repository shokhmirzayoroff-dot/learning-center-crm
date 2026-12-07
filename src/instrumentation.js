// Runs once when the Next.js server starts.
// Initializes the database so the super_admin exists on first run.
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { initDb } = await import("./lib/db/index.js");
    initDb();
  }
}
