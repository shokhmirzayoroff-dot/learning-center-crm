"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { getDb } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { deleteOtherSessions } from "@/lib/auth/session";
import { getT } from "@/i18n";
import { saveProfileDetails } from "@/lib/users";
import { deletePhoto, savePhoto } from "@/lib/photos";
import { readProfileDetails } from "@/lib/validation";

// Users edit their own contact details. Name, username and role stay admin-only.
export async function updateMyProfile(formData) {
  const user = await requireUser();
  const t = await getT();
  const { values, errorKey } = readProfileDetails(formData, user.role);
  if (errorKey) return { error: t(errorKey) };
  saveProfileDetails(user.id, values);
  revalidatePath("/profile", "layout");
  return { message: t("common.saved") };
}

export async function uploadMyPhoto(formData) {
  const user = await requireUser();
  const t = await getT();
  const errorKey = await savePhoto(user.id, formData.get("photo"));
  if (errorKey) return { error: t(errorKey) };
  revalidatePath("/", "layout"); // header avatar too
  return { message: t("profile.photoSaved") };
}

export async function removeMyPhoto() {
  const user = await requireUser();
  deletePhoto(user.id);
  revalidatePath("/", "layout");
}

export async function changeMyPassword(formData) {
  const user = await requireUser();
  const t = await getT();
  const current = String(formData.get("current_password") ?? "");
  const next = String(formData.get("new_password") ?? "");

  const db = getDb();
  const hash = db.prepare("SELECT password_hash FROM users WHERE id = ?").pluck().get(user.id);
  if (!(await bcrypt.compare(current, hash))) return { error: t("profile.errors.currentPassword") };
  if (next.length < 8) return { error: t("users.errors.password") };

  db.prepare("UPDATE users SET password_hash = ? WHERE id = ?").run(bcrypt.hashSync(next, 10), user.id);
  await deleteOtherSessions(user.id); // this browser stays logged in
  return { message: t("profile.passwordChanged") };
}
