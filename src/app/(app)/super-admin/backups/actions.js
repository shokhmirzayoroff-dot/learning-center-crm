"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { createBackup } from "@/lib/backup";

// Makes (or refreshes) today's backup right now.
export async function createBackupAction() {
  await requireUser(["super_admin"]);
  const t = await getT();
  try {
    const name = await createBackup({ force: true });
    revalidatePath("/super-admin/backups");
    return { message: t("backups.created", { name }) };
  } catch (error) {
    console.error("[backup]", error);
    return { error: t("backups.failed") };
  }
}
