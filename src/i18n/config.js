// Safe to import anywhere (no server code).
export const LOCALES = ["uz", "en", "ru"];
export const DEFAULT_LOCALE = "uz";
export const LOCALE_COOKIE = "lang";

// Shown in the language switcher, always in their own language.
export const LOCALE_NAMES = { uz: "O'zbekcha", en: "English", ru: "Русский" };
export const LOCALE_SHORT = { uz: "UZ", en: "EN", ru: "RU" };

export function isLocale(value) {
  return LOCALES.includes(value);
}
