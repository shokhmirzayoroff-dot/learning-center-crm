import { getLocale, getT } from "@/i18n";
import { LOCALES, LOCALE_NAMES, LOCALE_SHORT } from "@/i18n/config";
import { setLocale } from "@/i18n/actions";

// Three small buttons: UZ | EN | RU. Works without client JavaScript.
export default async function LanguageSwitcher() {
  const current = await getLocale();
  const t = await getT();

  return (
    <form action={setLocale} aria-label={t("nav.language")} className="flex rounded-lg border border-zinc-300 text-xs">
      {LOCALES.map((locale) => (
        <button
          key={locale}
          type="submit"
          name="locale"
          value={locale}
          title={LOCALE_NAMES[locale]}
          aria-pressed={locale === current}
          className={`px-2 py-1.5 font-medium first:rounded-l-lg last:rounded-r-lg ${
            locale === current ? "bg-zinc-900 text-white" : "text-zinc-600 hover:bg-zinc-100"
          }`}
        >
          {LOCALE_SHORT[locale]}
        </button>
      ))}
    </form>
  );
}
