"use server";

import { revalidatePath } from "next/cache";
import { getDb } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { STAFF_ROLES } from "@/lib/permissions";
import { savePayment } from "@/lib/payments";
import { readPaymentForm } from "@/lib/validation";

// Marks one student's month in one group as paid or debt (insert or update, never a duplicate).
export async function savePaymentAction(formData) {
  await requireUser(STAFF_ROLES);
  const t = await getT();
  const { values, errorKey } = readPaymentForm(formData);
  if (errorKey) return { error: t(errorKey) };

  const student = getDb()
    .prepare(
      `SELECT u.full_name FROM group_students gs JOIN users u ON u.id = gs.student_id
       WHERE gs.group_id = ? AND gs.student_id = ?`,
    )
    .get(values.group_id, values.student_id);
  if (!student) return { error: t("payments.errors.notInGroup") };

  savePayment(values);
  revalidatePath("/admin/payments");
  return { message: t("payments.saved", { name: student.full_name, status: t(`payments.${values.status}`) }) };
}
