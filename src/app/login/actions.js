"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { getT } from "@/i18n";
import { createSession, deleteSession } from "@/lib/auth/session";
import { homeForRole } from "@/lib/auth/roles";
import { clearFailures, isBlocked, recordFailure } from "@/lib/auth/rate-limit";
import { audit } from "@/lib/audit";

// Used when the username does not exist, so the response takes the same time.
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 10);

export async function login(prevState, formData) {
  const username = String(formData.get("username") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  // `at` makes every error a new value, so the form can replay its animations.
  // `wrong`: login or password did not match, so the form crumbles and clears both
  // fields (we never say which one was wrong, so logins can't be guessed).
  const fail = (error, wrong = false) => ({ error, username: wrong ? "" : username, wrong, at: Date.now() });
  const t = await getT();

  if (!username || !password) {
    return fail(t("login.errors.required"));
  }

  const key = username.toLowerCase();
  if (isBlocked(key)) {
    return fail(t("login.errors.tooMany"));
  }

  const user = getDb()
    .prepare(
      "SELECT id, full_name, role, password_hash, is_active FROM users WHERE username = ?",
    )
    .get(username);

  const passwordOk = await bcrypt.compare(
    password,
    user?.password_hash ?? DUMMY_HASH,
  );

  if (!user || !passwordOk) {
    recordFailure(key);
    return fail(t("login.errors.invalid"), true);
  }
  if (!user.is_active) {
    return fail(t("login.errors.disabled"));
  }

  clearFailures(key);
  await createSession(user.id);
  // Staff and teacher sign-ins are logged (students are too many to be useful here).
  if (user.role !== "student" && user.role !== "parent") await audit("login", {}, null, user);
  redirect(homeForRole(user.role));
}

export async function logout() {
  await deleteSession();
  redirect("/login");
}
