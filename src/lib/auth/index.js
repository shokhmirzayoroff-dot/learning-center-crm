import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { getSessionUser } from "./session";
import { homeForRole } from "./roles";

// Current user for this request (read once per request), or null.
export const getCurrentUser = cache(getSessionUser);

// Use at the top of every protected page and Server Action.
// - not logged in       -> /login
// - logged in, no access -> the user's own dashboard
export async function requireUser(allowedRoles) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    redirect(homeForRole(user.role));
  }
  return user;
}
