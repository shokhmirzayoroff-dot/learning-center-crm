"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { STAFF_ROLES } from "@/lib/permissions";
import { audit } from "@/lib/audit";
import { checkImport, MAX_IMPORT_BYTES, saveImport } from "@/lib/user-import";

// Checks the whole file first; saves only when every row is right.
// Returns { errors: [text], more } or { created: [...] , message }.
export async function importUsersAction(formData) {
  const actor = await requireUser(STAFF_ROLES);
  const t = await getT();
  const file = formData.get("file");
  if (!file || typeof file === "string" || file.size === 0) return { errors: [t("import.errors.noFile")] };
  if (file.size > MAX_IMPORT_BYTES) return { errors: [t("import.errors.size")] };

  const result = checkImport(Buffer.from(await file.arrayBuffer()), file.name, actor.role);
  if (result.errors) {
    const errors = result.errors.map((e) => {
      const text = t(e.key, e.params ?? {});
      return e.row ? t("import.rowError", { row: e.row, text }) : text;
    });
    return { errors, more: (result.total ?? 0) - result.errors.length };
  }
  const created = saveImport(result.rows);
  await audit("user_import", { type: "file", name: file.name }, { count: created.length });
  revalidatePath("/admin", "layout");
  return { created, message: t("import.done", { count: created.length }) };
}
