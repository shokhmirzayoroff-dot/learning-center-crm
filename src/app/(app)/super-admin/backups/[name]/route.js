import fs from "node:fs";
import { getCurrentUser } from "@/lib/auth";
import { backupPath } from "@/lib/backup";

// GET /super-admin/backups/crm-YYYY-MM-DD.db: download one backup file.
export async function GET(request, { params }) {
  const user = await getCurrentUser();
  if (user?.role !== "super_admin") return new Response(null, { status: 403 });
  const { name } = await params;
  const file = backupPath(name);
  if (!file) return new Response(null, { status: 404 });
  return new Response(fs.readFileSync(file), {
    headers: {
      "Content-Type": "application/vnd.sqlite3",
      "Content-Disposition": `attachment; filename="${name}"`,
      "Cache-Control": "no-store",
    },
  });
}
