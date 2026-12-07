import "server-only";
import { getDb } from "@/lib/db";

// Read-only queries for the dashboards. 

export { currentMonth } from "@/lib/dates";

export function countUsersByRole() {
  const rows = getDb()
    .prepare("SELECT role, COUNT(*) AS n FROM users WHERE is_active = 1 GROUP BY role")
    .all();
  return Object.fromEntries(rows.map((r) => [r.role, r.n]));
}
