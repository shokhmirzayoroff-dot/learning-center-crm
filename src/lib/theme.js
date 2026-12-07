import "server-only";
import { cookies } from "next/headers";

export const THEMES = ["light", "dark"];
export const THEME_COOKIE = "theme";

// Current colour theme from the "theme" cookie. Default: light.
export async function getTheme() {
  const value = (await cookies()).get(THEME_COOKIE)?.value;
  return THEMES.includes(value) ? value : "light";
}
