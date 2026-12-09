import { getCurrentUser } from "@/lib/auth";
import { STAFF_ROLES } from "@/lib/permissions";
import { buildXlsx } from "@/lib/xlsx";
import { IMPORT_COLUMNS } from "@/lib/user-import";

// GET /admin/users/import/template -> an Excel file with the right columns and two example rows.
export async function GET() {
  const user = await getCurrentUser();
  if (!user || !STAFF_ROLES.includes(user.role)) return new Response(null, { status: 404 });
  const rows = [
    IMPORT_COLUMNS,
    ["Aliyev Vali", "vali.aliyev", "", "student", "+998901234567", "", "2010-05-03", "+998901112233", "+998904445566", "Toshkent"],
    ["Karimova Nodira", "nodira.k", "parol1234", "teacher", "+998935556677", "", "", "", "", "Toshkent, Chilonzor"],
  ];
  const file = buildXlsx([{ name: "Users", rows, widths: [24, 18, 14, 10, 16, 20, 12, 16, 16, 20] }]);
  return new Response(file, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="users-template.xlsx"',
    },
  });
}
