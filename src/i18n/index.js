import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { DEFAULT_LOCALE, LOCALE_COOKIE, isLocale } from "./config";
import uz from "./uz";
import en from "./en";
import ru from "./ru";

// To add a language: create xx.js with the same keys and add it here and in config.js.
const DICTIONARIES = { uz, en, ru };

// Current language from the "lang" cookie, or the default (Uzbek).
export const getLocale = cache(async () => {
  const value = (await cookies()).get(LOCALE_COOKIE)?.value;
  return isLocale(value) ? value : DEFAULT_LOCALE;
});

// Looks up "a.b.c" in the dictionary and fills {placeholders}.
// Falls back to English, then to the key itself, if a text is missing.
function translate(dict, key, vars) {
  const pick = (d) => key.split(".").reduce((obj, part) => obj?.[part], d);
  let text = pick(dict) ?? pick(en) ?? key;
  if (vars) {
    for (const [name, value] of Object.entries(vars)) {
      text = text.replaceAll(`{${name}}`, String(value));
    }
  }
  return text;
}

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
