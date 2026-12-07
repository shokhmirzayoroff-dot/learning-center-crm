"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { getT } from "@/i18n";
import { createSession, deleteSession } from "@/lib/auth/session";
import { homeForRole } from "@/lib/auth/roles";
import { clearFailures, isBlocked, recordFailure } from "@/lib/auth/rate-limit";

// Used when the username does not exist, so the response takes the same time.
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 10);

export async function login(prevState, formData) {
  const username = String(formData.get("username") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const t = await getT();

  if (!username || !password) {
    return { error: t("login.errors.required"), username };
  }

  const key = username.toLowerCase();
  if (isBlocked(key)) {
    return { error: t("login.errors.tooMany"), username };
  }

  const user = getDb()
    .prepare(
      "SELECT id, role, password_hash, is_active FROM users WHERE username = ?",
    )
    .get(username);

  const passwordOk = await bcrypt.compare(
    password,
    user?.password_hash ?? DUMMY_HASH,
  );

  if (!user || !passwordOk) {
    recordFailure(key);
    return { error: t("login.errors.invalid"), username };
  }
  if (!user.is_active) {
    return { error: t("login.errors.disabled"), username };
  }

  clearFailures(key);
  await createSession(user.id);
  redirect(homeForRole(user.role));
}

export async function logout() {
  await deleteSession();
  redirect("/login");
}
