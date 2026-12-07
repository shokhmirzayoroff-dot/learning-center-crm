"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { createSession, deleteSession } from "@/lib/auth/session";
import { homeForRole } from "@/lib/auth/roles";
import { clearFailures, isBlocked, recordFailure } from "@/lib/auth/rate-limit";

// Used when the username does not exist, so the response takes the same time.
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 10);
const INVALID = "Invalid username or password.";

export async function login(prevState, formData) {
  const username = String(formData.get("username") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!username || !password) {
    return { error: "Enter your username and password.", username };
  }

  const key = username.toLowerCase();
  if (isBlocked(key)) {
    return {
      error: "Too many failed attempts. Try again in 15 minutes.",
      username,
    };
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
    return { error: INVALID, username };
  }
  if (!user.is_active) {
    return { error: "This account is disabled. Contact the administrator.", username };
  }

  clearFailures(key);
  await createSession(user.id);
  redirect(homeForRole(user.role));
}

export async function logout() {
  await deleteSession();
  redirect("/login");
}
