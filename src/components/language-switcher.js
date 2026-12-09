import { getLocale, getT } from "@/i18n";
import { LOCALES, LOCALE_NAMES, LOCALE_SHORT } from "@/i18n/config";
import { setLocale } from "@/i18n/actions";

// Three small buttons: UZ | EN | RU. Works without client JavaScript.
// `glass`: white see-through look for coloured backgrounds (login screen).
export default async function LanguageSwitcher({ glass = false }) {
  const current = await getLocale();
  const t = await getT();

  return (
    <form action={setLocale} aria-label={t("nav.language")} className={`flex rounded-lg border text-xs ${glass ? "border-white/40 bg-white/10 backdrop-blur-sm" : "border-line-strong"}`}>
      {LOCALES.map((locale) => (
        <button
          key={locale}
          type="submit"
          name="locale"
          value={locale}
          title={LOCALE_NAMES[locale]}
          aria-pressed={locale === current}
          className={`px-2 py-1.5 font-medium first:rounded-l-lg last:rounded-r-lg ${
            locale === current
              ? glass ? "bg-white text-indigo-900" : "bg-primary text-on-primary"
              : glass ? "text-white/85 hover:bg-white/15" : "text-muted hover:bg-soft"
          }`}
        >
          {LOCALE_SHORT[locale]}
        </button>
      ))}
    </form>
  );
}
