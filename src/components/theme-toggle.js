import { getT } from "@/i18n";
import { getTheme } from "@/lib/theme";
import { setTheme } from "@/lib/theme-actions";

// One button: shows a moon in light mode and a sun in dark mode. No client JS.
// `glass`: white see-through look for coloured backgrounds (login screen).
export default async function ThemeToggle({ glass = false }) {
  const t = await getT();
  const next = (await getTheme()) === "dark" ? "light" : "dark";
  const label = next === "dark" ? t("nav.darkMode") : t("nav.lightMode");

  return (
    <form action={setTheme}>
      <button
        type="submit"
        name="theme"
        value={next}
        title={label}
        aria-label={label}
        className={`flex h-8 w-8 items-center justify-center rounded-lg border ${
          glass
            ? "border-white/40 bg-white/10 text-white backdrop-blur-sm hover:bg-white/20"
            : "border-line-strong text-muted hover:bg-soft hover:text-fg"
        }`}
      >
        {next === "dark" ? (
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" strokeLinecap="round" />
          </svg>
        )}
      </button>
    </form>
  );
}
