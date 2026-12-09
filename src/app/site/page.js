import Link from "next/link";
import Image from "next/image";
import { getT } from "@/i18n";
import { BRAND } from "@/config/brand";
import LogoMark from "@/components/logo-mark";
import Icon from "@/components/icons";
import ActionForm from "@/components/action-form";
import { Field, inputClass } from "@/components/ui";
import { contactAction } from "./actions";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("site.metaTitle"), description: t("site.heroText") };
}

const FEATURES = [
  ["users", "primary", "students"],
  ["wallet", "secondary", "payments"],
  ["checkCircle", "accent", "teaching"],
  ["heart", "primary", "parents"],
  ["bell", "secondary", "reminders"],
  ["report", "accent", "reports"],
  ["spark", "primary", "leads"],
  ["gift", "secondary", "points"],
];
const TONES = {
  primary: "bg-primary-soft text-primary",
  secondary: "bg-secondary-soft text-secondary",
  accent: "bg-accent-soft text-accent",
};
const SHOTS = [
  ["admin", "-rotate-6 translate-y-6"],
  ["student", "z-10 scale-105"],
  ["parent", "rotate-6 translate-y-6"],
];
const ROLES = ["admin", "teacher", "student", "parent"];
const PLANS = [
  ["start", false],
  ["standard", true],
  ["pro", false],
];

// Public sales page for learning-center owners: what the app does, who uses it,
// prices (to be agreed) and a "request a demo" form that becomes a lead.
export default async function SitePage() {
  const t = await getT();
  return (
    <main className="flex-1 bg-bg">
      {/* Hero */}
      <section className="hero-bg relative overflow-hidden text-white">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="float-slow absolute -right-24 -top-24 h-96 w-96 rounded-full border border-white/15" />
          <div className="float-slow absolute -left-24 bottom-0 h-72 w-72 rounded-full bg-white/5 [animation-delay:-3s]" />
        </div>
        <div className="relative mx-auto max-w-6xl px-5 pt-[max(1.25rem,env(safe-area-inset-top))]">
          <nav className="flex items-center justify-between gap-3 py-2">
            <span className="flex items-center gap-2 font-semibold">
              <LogoMark size="sm" glass /> {BRAND.fullName}
            </span>
            <Link href="/login" className="rounded-full bg-white/15 px-4 py-1.5 text-sm font-medium ring-1 ring-white/30 hover:bg-white/25">
              {t("site.signIn")}
            </Link>
          </nav>
          <div className="grid items-center gap-10 pb-16 pt-10 lg:grid-cols-2 lg:pb-24">
            <div className="fade-up">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-wider ring-1 ring-white/25">
                <Icon name="spark" className="h-3.5 w-3.5" /> {t("site.badge")}
              </span>
              <h1 className="mt-4 text-4xl font-bold leading-tight tracking-tight sm:text-5xl">{t("site.heroTitle")}</h1>
              <p className="mt-4 max-w-xl text-lg text-white/85">{t("site.heroText")}</p>
              <div className="mt-7 flex flex-wrap gap-3">
                <a href="#contact" className="rounded-full bg-white px-6 py-3 font-semibold text-primary shadow-lg hover:bg-white/90">
                  {t("site.ctaDemo")}
                </a>
                <a href="#features" className="rounded-full px-6 py-3 font-semibold ring-1 ring-white/40 hover:bg-white/10">
                  {t("site.ctaMore")}
                </a>
              </div>
              <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/85">
                {["languages", "phone", "offline", "fast"].map((k) => (
                  <li key={k} className="flex items-center gap-1.5">
                    <Icon name="checkCircle" className="h-4 w-4 text-teal-300" /> {t(`site.facts.${k}`)}
                  </li>
                ))}
              </ul>
            </div>
            <div className="flex justify-center pb-6">
              {SHOTS.map(([name, look]) => (
                <Image
                  key={name}
                  src={`/site/${name}.webp`}
                  alt={t(`site.shots.${name}`)}
                  width={585}
                  height={996}
                  priority={name === "student"}
                  className={`-mx-4 w-36 rounded-[1.75rem] shadow-2xl ring-4 ring-white/25 sm:w-44 lg:w-48 ${look}`}
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="mx-auto max-w-6xl scroll-mt-6 px-5 py-16">
        <h2 className="text-center text-3xl font-bold tracking-tight">{t("site.featuresTitle")}</h2>
        <p className="mx-auto mt-2 max-w-2xl text-center text-muted">{t("site.featuresText")}</p>
        <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map(([icon, tone, key]) => (
            <li key={key} className="rounded-3xl bg-surface p-5 shadow-sm ring-1 ring-line">
              <span className={`flex h-11 w-11 items-center justify-center rounded-2xl ${TONES[tone]}`}>
                <Icon name={icon} className="h-5 w-5" />
              </span>
              <h3 className="mt-4 font-semibold">{t(`site.features.${key}.title`)}</h3>
              <p className="mt-1 text-sm text-muted">{t(`site.features.${key}.text`)}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* Who uses it */}
      <section className="bg-surface py-16 ring-1 ring-line">
        <div className="mx-auto max-w-6xl px-5">
          <h2 className="text-center text-3xl font-bold tracking-tight">{t("site.rolesTitle")}</h2>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {ROLES.map((role, i) => (
              <div key={role} className={`rounded-3xl bg-gradient-to-br p-5 ring-1 ring-line ${["from-primary-soft", "from-secondary-soft", "from-accent-soft", "from-primary-soft"][i]} to-surface`}>
                <div className="text-sm font-semibold uppercase tracking-wider text-muted">{t(`roles.${role}`)}</div>
                <p className="mt-2 text-sm">{t(`site.roles.${role}`)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Prices */}
      <section id="prices" className="mx-auto max-w-6xl scroll-mt-6 px-5 py-16">
        <h2 className="text-center text-3xl font-bold tracking-tight">{t("site.pricesTitle")}</h2>
        <p className="mx-auto mt-2 max-w-2xl text-center text-muted">{t("site.pricesText")}</p>
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {PLANS.map(([plan, best]) => (
            <div key={plan} className={`flex flex-col rounded-3xl p-6 ring-1 ${best ? "bg-primary text-on-primary shadow-xl ring-primary" : "bg-surface ring-line"}`}>
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-lg font-semibold">{t(`site.plans.${plan}.name`)}</h3>
                {best && <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-semibold">{t("site.popular")}</span>}
              </div>
              <div className={`mt-1 text-sm ${best ? "text-white/80" : "text-muted"}`}>{t(`site.plans.${plan}.who`)}</div>
              <div className="mt-5 text-3xl font-bold">{t("site.priceSoon")}</div>
              <ul className={`mt-5 space-y-2 text-sm ${best ? "text-white/90" : ""}`}>
                {t(`site.plans.${plan}.items`).split("|").map((item) => (
                  <li key={item} className="flex gap-2">
                    <Icon name="checkCircle" className={`mt-0.5 h-4 w-4 shrink-0 ${best ? "text-teal-300" : "text-secondary"}`} /> {item}
                  </li>
                ))}
              </ul>
              <a href="#contact" className={`mt-6 rounded-full px-5 py-2.5 text-center font-semibold ${best ? "bg-white text-primary" : "bg-primary-soft text-primary"} hover:opacity-90`}>
                {t("site.ctaDemo")}
              </a>
            </div>
          ))}
        </div>
      </section>

      {/* Contact */}
      <section id="contact" className="scroll-mt-6 px-5 pb-20">
        <div className="mx-auto grid max-w-5xl gap-8 rounded-[2rem] bg-gradient-to-br from-secondary-soft via-surface to-accent-soft p-6 ring-1 ring-line sm:p-10 md:grid-cols-2">
          <div>
            <h2 className="text-3xl font-bold tracking-tight">{t("site.contact.title")}</h2>
            <p className="mt-3 text-muted">{t("site.contact.text")}</p>
            <ul className="mt-6 space-y-2 text-sm">
              {["one", "two", "three"].map((k, i) => (
                <li key={k} className="flex items-center gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-on-primary">{i + 1}</span>
                  {t(`site.contact.steps.${k}`)}
                </li>
              ))}
            </ul>
          </div>
          <ActionForm
            action={contactAction}
            submitLabel={t("site.contact.send")}
            pendingLabel={t("site.contact.sending")}
            resetOnSuccess
            buttonClassName="w-full rounded-full bg-primary px-5 py-3 font-semibold text-on-primary hover:bg-primary-hover disabled:opacity-60"
          >
            <Field label={t("site.contact.name")} htmlFor="full_name">
              <input id="full_name" name="full_name" required maxLength={100} autoComplete="name" className={inputClass} />
            </Field>
            <Field label={t("site.contact.phone")} htmlFor="phone">
              <input id="phone" name="phone" type="tel" required placeholder="+998 90 123 45 67" autoComplete="tel" className={inputClass} />
            </Field>
            <Field label={t("site.contact.center")} htmlFor="note">
              <textarea id="note" name="note" rows={3} maxLength={500} placeholder={t("site.contact.centerPlaceholder")} className={inputClass} />
            </Field>
            <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
          </ActionForm>
        </div>
      </section>

      <footer className="border-t border-line py-6 text-center text-sm text-muted">
        © {new Date().getFullYear()} {BRAND.fullName} · <Link href="/login" className="hover:text-fg">{t("site.signIn")}</Link>
      </footer>
    </main>
  );
}
