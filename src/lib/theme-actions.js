"use server";

import { cookies } from "next/headers";
import { THEME_COOKIE, THEMES } from "./theme";

// Saves the chosen theme for one year. The page re-renders with it.
export async function setTheme(formData) {
  const theme = String(formData.get("theme") ?? "");
  if (!THEMES.includes(theme)) return;
  (await cookies()).set(THEME_COOKIE, theme, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
}
