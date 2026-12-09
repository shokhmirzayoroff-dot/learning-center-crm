import { isSelfOrParent } from "@/lib/parents";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { readStoredHomeworkFile } from "@/lib/homework-files";
import { STAFF_ROLES } from "@/lib/permissions";
import { toId } from "@/lib/format";

// GET /homework-file/12 -> the file attached to homework 12.
// Only staff, the group's teacher and students of the group and their parents.
export async function GET(request, { params }) {
  const user = await getCurrentUser();
  if (!user) return new Response(null, { status: 401 });
  const db = getDb();
  const hw = db
    .prepare("SELECT h.group_id, h.file_path, h.file_name, g.teacher_id FROM homeworks h JOIN groups g ON g.id = h.group_id WHERE h.id = ?")
    .get(toId((await params).id));
  const allowed =
    hw &&
    (STAFF_ROLES.includes(user.role) ||
      (user.role === "teacher" && hw.teacher_id === user.id) ||
      ((user.role === "student" || user.role === "parent") &&
        db
          .prepare("SELECT student_id FROM group_students WHERE group_id = ?")
          .pluck()
          .all(hw.group_id)
          .some((studentId) => isSelfOrParent(user, studentId))));
  if (!allowed) return new Response(null, { status: 404 });
  const file = readStoredHomeworkFile(hw.file_path);
  if (!file) return new Response(null, { status: 404 });
  const name = encodeURIComponent(hw.file_name || "file");
  return new Response(file.data, {
    headers: {
      "Content-Type": file.mime,
      // PDFs and pictures open in the browser, Office files download.
      "Content-Disposition": `${file.mime.startsWith("image/") || file.mime === "application/pdf" ? "inline" : "attachment"}; filename*=UTF-8''${name}`,
      "Cache-Control": "private, max-age=3600",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
