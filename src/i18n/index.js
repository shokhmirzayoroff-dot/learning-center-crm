import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { DEFAULT_LOCALE, LOCALE_COOKIE, isLocale } from "./config";
import { DICTIONARIES, translate } from "./translate";

// Current language from the "lang" cookie, or the default (Uzbek).
export const getLocale = cache(async () => {
  const value = (await cookies()).get(LOCALE_COOKIE)?.value;
  return isLocale(value) ? value : DEFAULT_LOCALE;
});

// Usage in Server Components and Server Actions:
//   const t = await getT();
//   t("dashboard.welcome", { name: user.full_name })
export async function getT() {
  const dict = DICTIONARIES[await getLocale()];
  return (key, vars) => translate(dict, key, vars);
}

// Whole dictionary of the current language, e.g. to pass a few texts to a Client Component.
export async function getDictionary() {
  return DICTIONARIES[await getLocale()];
}
