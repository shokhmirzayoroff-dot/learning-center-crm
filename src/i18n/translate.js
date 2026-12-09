// Dictionaries and the lookup function, without any request (cookie) code,
// so they can be used outside a page too (e.g. push notifications from a timer).
import { DEFAULT_LOCALE, isLocale } from "./config.js";
import uz from "./uz.js";
import en from "./en.js";
import ru from "./ru.js";

// To add a language: create xx.js with the same keys and add it here and in config.js.
export const DICTIONARIES = { uz, en, ru };

// Looks up "a.b.c" in the dictionary and fills {placeholders}.
// Falls back to English, then to the key itself, if a text is missing.
export function translate(dict, key, vars) {
  const pick = (d) => key.split(".").reduce((obj, part) => obj?.[part], d);
  let text = pick(dict) ?? pick(en) ?? key;
  if (vars) {
    for (const [name, value] of Object.entries(vars)) {
      text = text.replaceAll(`{${name}}`, String(value));
    }
  }
  return text;
}

// t() for a given language, e.g. tFor("ru")("nav.payments").
export function tFor(locale) {
  const dict = DICTIONARIES[isLocale(locale) ? locale : DEFAULT_LOCALE];
  return (key, vars) => translate(dict, key, vars);
}
