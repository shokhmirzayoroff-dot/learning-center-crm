import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { homeForRole } from "@/lib/auth/roles";
import { getT } from "@/i18n";
import { BRAND } from "@/config/brand";
import LanguageSwitcher from "@/components/language-switcher";
import LogoMark from "@/components/logo-mark";
import ThemeToggle from "@/components/theme-toggle";
import LoginForm from "./login-form";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("login.title") };
}

// Phone-first login: coloured hero on top, form in a sheet that slides up.
// On wide screens the same layout sits in a centred card.
export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) redirect(homeForRole(user.role));

  const t = await getT();
  const labels = {
    username: t("login.username"),
    password: t("login.password"),
    usernamePlaceholder: t("login.usernamePlaceholder"),
    passwordPlaceholder: t("login.passwordPlaceholder"),
    showPassword: t("login.showPassword"),
    hidePassword: t("login.hidePassword"),
    submit: t("login.submit"),
    submitting: t("login.submitting"),
  };

  return (
    <main className="relative flex flex-1 sm:items-center sm:justify-center sm:p-6">
      {/* Soft colour blobs behind the card on wide screens */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 hidden overflow-hidden sm:block">
        <div className="float-slow absolute -left-24 -top-24 h-80 w-80 rounded-full bg-primary/20 blur-3xl" />
        <div className="float-slow absolute -right-20 top-1/3 h-80 w-80 rounded-full bg-secondary/20 blur-3xl [animation-delay:-3s]" />
        <div className="float-slow absolute -bottom-24 left-1/3 h-80 w-80 rounded-full bg-accent/20 blur-3xl [animation-delay:-6s]" />
      </div>

      <div className="relative flex w-full flex-1 flex-col overflow-hidden sm:max-w-md sm:flex-none sm:rounded-[2rem] sm:shadow-2xl sm:ring-1 sm:ring-line">
        {/* Hero */}
        <section className="hero-bg relative overflow-hidden px-6 pb-16 pt-[max(1.25rem,env(safe-area-inset-top))] text-white">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            <div className="float-slow absolute -right-16 -top-10 h-56 w-56 rounded-full border border-white/15" />
            <div className="float-slow absolute -right-6 top-6 h-40 w-40 rounded-full border border-white/10 [animation-delay:-4s]" />
            <div className="float-slow absolute -left-20 bottom-0 h-48 w-48 rounded-full bg-white/5 [animation-delay:-2s]" />
          </div>

          <div className="relative flex items-center justify-end gap-2 pt-1">
            <LanguageSwitcher glass />
            <ThemeToggle glass />
          </div>

          <div className="relative mt-8 sm:mt-6">
            <div className="fade-up" style={{ animationDelay: "0.1s" }}>
              <LogoMark size="lg" glass />
            </div>
            <h1 className="fade-up mt-6 text-3xl font-bold tracking-tight" style={{ animationDelay: "0.2s" }}>
              {t("login.welcome")}
            </h1>
            <p className="fade-up mt-2 max-w-xs text-white/80" style={{ animationDelay: "0.3s" }}>
              {t("login.tagline")}
            </p>
          </div>
        </section>

        {/* Form sheet */}
        <section className="sheet-in relative -mt-8 flex flex-1 flex-col rounded-t-[2rem] bg-surface px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-7" style={{ animationDelay: "0.15s" }}>
          <div aria-hidden="true" className="mx-auto -mt-3 mb-4 h-1 w-10 rounded-full bg-line-strong sm:hidden" />
          <h2 className="text-xl font-semibold">{t("login.title")}</h2>
          <p className="mt-1 text-sm text-muted">{t("login.subtitle")}</p>
          <LoginForm labels={labels} />
          <p className="mt-6 text-center text-xs text-muted">{t("login.forgot")}</p>
          <p className="mt-auto pt-8 text-center text-xs text-muted/70">
            © {BRAND.fullName}
          </p>
        </section>
      </div>
    </main>
  );
}
