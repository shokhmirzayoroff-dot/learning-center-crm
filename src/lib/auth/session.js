import "server-only";
import crypto from "node:crypto";
import { cookies } from "next/headers";
import { getDb } from "@/lib/db";

export const SESSION_COOKIE = "session";
const SESSION_DAYS = 7;

function hashToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

function isSecureCookie() {
  if (process.env.SESSION_COOKIE_SECURE) {
    return process.env.SESSION_COOKIE_SECURE === "true";
  }
  return process.env.NODE_ENV === "production";
}

// Creates a session row and sets the httpOnly cookie. Call from a Server Action.
export async function createSession(userId) {
  const db = getDb();
  const token = crypto.randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);

  // Housekeeping: drop expired sessions.
  db.prepare("DELETE FROM sessions WHERE expires_at <= ?").run(
    new Date().toISOString(),
  );
  db.prepare(
    "INSERT INTO sessions (id, user_id, expires_at) VALUES (?, ?, ?)",
  ).run(hashToken(token), userId, expiresAt.toISOString());

  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: isSecureCookie(),
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

// Returns the logged-in, active user for this request, or null.
export async function getSessionUser() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const user = getDb()
    .prepare(
      `SELECT u.id, u.full_name, u.username, u.role, u.photo_path
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.id = ? AND s.expires_at > ? AND u.is_active = 1`,
    )
    .get(hashToken(token), new Date().toISOString());

  return user ?? null;
}

// Deletes the session row and the cookie. Call from a Server Action.
export async function deleteSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (token) {
    getDb().prepare("DELETE FROM sessions WHERE id = ?").run(hashToken(token));
  }
  cookieStore.delete(SESSION_COOKIE);
}

// Logs the user out everywhere except this browser (e.g. after a password change).
export async function deleteOtherSessions(userId) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value ?? "";
  getDb().prepare("DELETE FROM sessions WHERE user_id = ? AND id != ?").run(userId, hashToken(token));
}
