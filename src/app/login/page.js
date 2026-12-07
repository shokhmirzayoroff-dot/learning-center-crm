import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { homeForRole } from "@/lib/auth/roles";
import { getT } from "@/i18n";
import LanguageSwitcher from "@/components/language-switcher";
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
    <main className="flex flex-1 items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-sm ring-1 ring-zinc-200 sm:p-8">
        <div className="flex items-start justify-between gap-3">
          <h1 className="text-xl font-semibold">{t("appName")}</h1>
          <LanguageSwitcher />
        </div>
        <p className="mt-1 text-sm text-zinc-600">{t("login.subtitle")}</p>
        <LoginForm labels={labels} />
      </div>
    </main>
  );
}
