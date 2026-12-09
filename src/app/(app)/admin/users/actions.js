"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { removeFromAllGroups, restoreGroups } from "@/lib/groups";
import { getT } from "@/i18n";
import { canManageRole, STAFF_ROLES } from "@/lib/permissions";
import { getUser, saveProfileDetails } from "@/lib/users";
import { deletePhoto, savePhoto } from "@/lib/photos";
import { readUserForm } from "@/lib/validation";
import { toId } from "@/lib/format";
import { audit } from "@/lib/audit";
import { setParentPassword } from "@/lib/parents";

const isUniqueError = (e) => e?.code === "SQLITE_CONSTRAINT_UNIQUE";

// Loads the target user and checks the current user may manage them.
async function loadManageable(formData) {
  const actor = await requireUser(STAFF_ROLES);
  const target = getUser(toId(formData.get("id")));
  if (!target || !canManageRole(actor.role, target.role)) return null;
  return target;
}

export async function createUser(formData) {
  const actor = await requireUser(STAFF_ROLES);
  const t = await getT();

  const { values, errorKey } = readUserForm(formData, { passwordRequired: true });
  if (errorKey) return { error: t(errorKey) };
  if (!canManageRole(actor.role, values.role)) return { error: t("users.errors.role") };

  let id;
  try {
    const db = getDb();
    id = db.transaction(() => {
      const newId = db
        .prepare("INSERT INTO users (full_name, username, password_hash, role) VALUES (?, ?, ?, ?)")
        .run(values.full_name, values.username, bcrypt.hashSync(values.password, 10), values.role).lastInsertRowid;
      saveProfileDetails(newId, values);
      return newId;
    })();
    await audit("user_create", { type: "user", id, name: values.full_name }, { role: values.role, username: values.username });
  } catch (e) {
    if (isUniqueError(e)) return { error: t("users.errors.usernameTaken") };
    throw e;
  }

  redirect(`/admin/users/${id}?created=1`);
}

export async function updateUser(formData) {
  const t = await getT();
  const target = await loadManageable(formData);
  if (!target) return { error: t("users.errors.role") };

  const { values, errorKey } = readUserForm(formData, { passwordRequired: false, role: target.role });
  if (errorKey) return { error: t(errorKey) };

  const db = getDb();
  try {
    db.transaction(() => {
      db.prepare("UPDATE users SET full_name = ?, username = ? WHERE id = ?").run(values.full_name, values.username, target.id);
      saveProfileDetails(target.id, values);
      if (values.password) {
        db.prepare("UPDATE users SET password_hash = ? WHERE id = ?").run(
          bcrypt.hashSync(values.password, 10),
          target.id,
        );
        // A new password logs the user out everywhere.
        db.prepare("DELETE FROM sessions WHERE user_id = ?").run(target.id);
      }
    })();
  } catch (e) {
    if (isUniqueError(e)) return { error: t("users.errors.usernameTaken") };
    throw e;
  }

  await audit("user_update", { type: "user", id: target.id }, values.password ? { password: true } : null);
  revalidatePath("/admin/users", "layout");
  return { message: t("common.saved") };
}

export async function setUserActive(formData) {
  const target = await loadManageable(formData);
  if (!target) return;

  const active = formData.get("active") === "1" ? 1 : 0;
  const db = getDb();
  db.prepare("UPDATE users SET is_active = ? WHERE id = ?").run(active, target.id);
  if (!active) db.prepare("DELETE FROM sessions WHERE user_id = ?").run(target.id);
  // A deactivated student has left the center: free their seats in groups
  // (logged as "left"), so teachers no longer see them in attendance.
  // The groups are remembered, so reactivating can put the student back.
  if (!active && target.role === "student") removeFromAllGroups(target.id);
  let restored = null;
  if (active && target.role === "student" && formData.get("restore_groups")) restored = restoreGroups(target);
  await audit(active ? "user_activate" : "user_deactivate", { type: "user", id: target.id }, restored ? { restored: restored.filter((g) => g.ok).map((g) => g.name) } : null);

  revalidatePath("/admin/users", "layout");
  revalidatePath("/admin/groups", "layout");
  if (restored) {
    const back = restored.filter((g) => g.ok).map((g) => g.name).join(", ");
    const not = restored.filter((g) => !g.ok).map((g) => g.name).join(", ");
    redirect(`/admin/users/${target.id}?${new URLSearchParams({ restored: back, notRestored: not })}`);
  }
}

// Staff can set or remove the photo of a user they manage.
export async function uploadUserPhoto(formData) {
  const t = await getT();
  const target = await loadManageable(formData);
  if (!target) return { error: t("users.errors.role") };
  const errorKey = await savePhoto(target.id, formData.get("photo"));
  if (errorKey) return { error: t(errorKey) };
  revalidatePath("/admin/users", "layout");
  return { message: t("profile.photoSaved") };
}

export async function removeUserPhoto(formData) {
  const target = await loadManageable(formData);
  if (!target) return;
  deletePhoto(target.id);
  revalidatePath("/admin/users", "layout");
}

// New one-time password for a parent account; shown once so the admin can pass it on.
export async function parentPasswordAction(formData) {
  const t = await getT();
  const target = await loadManageable(formData);
  if (!target || target.role !== "parent") return { error: t("users.errors.role") };
  const password = setParentPassword(target.id);
  getDb().prepare("DELETE FROM sessions WHERE user_id = ?").run(target.id);
  await audit("parent_password", { type: "user", id: target.id });
  return { message: t("parents.passwordSet", { username: target.username, password }) };
}
