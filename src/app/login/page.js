import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { homeForRole } from "@/lib/auth/roles";
import { getT } from "@/i18n";
import LanguageSwitcher from "@/components/language-switcher";
import ThemeToggle from "@/components/theme-toggle";
import LoginForm from "./login-form";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("login.title") };
}

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) redirect(homeForRole(user.role));

  const t = await getT();
  const labels = {
    username: t("login.username"),
    password: t("login.password"),
    submit: t("login.submit"),
    submitting: t("login.submitting"),
  };

  return (
    <main className="relative flex flex-1 items-center justify-center overflow-hidden p-4">
      {/* Soft colour blobs in the three theme colours */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute -left-24 -top-24 h-72 w-72 rounded-full bg-primary/20 blur-3xl" />
        <div className="absolute -right-20 top-1/3 h-72 w-72 rounded-full bg-secondary/20 blur-3xl" />
        <div className="absolute -bottom-24 left-1/3 h-72 w-72 rounded-full bg-accent/20 blur-3xl" />
      </div>
      <div className="relative w-full max-w-sm overflow-hidden rounded-2xl bg-surface shadow-lg ring-1 ring-line">
        <div className="h-1.5 bg-gradient-to-r from-primary via-secondary to-accent" />
        <div className="p-6 sm:p-8">
          <div className="flex items-center justify-between gap-2">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-primary via-secondary to-accent text-lg font-bold text-on-primary" aria-hidden="true">
              C
            </span>
            <div className="flex items-center gap-2">
              <LanguageSwitcher />
              <ThemeToggle />
            </div>
          </div>
          <h1 className="mt-4 text-xl font-semibold">{t("appName")}</h1>
          <p className="mt-1 text-sm text-muted">{t("login.subtitle")}</p>
          <LoginForm labels={labels} />
        </div>
      </div>
    </main>
  );
}
