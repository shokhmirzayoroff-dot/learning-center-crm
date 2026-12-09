import Link from "next/link";
import Icon from "./icons";

// Building blocks for the home screens (student, staff, teacher):
// a coloured hero card, quick-action tiles, section titles, horizontal card rows
// and an activity feed grouped by day.

const TONE_ICON = {
  primary: "bg-primary-soft text-primary",
  secondary: "bg-secondary-soft text-secondary",
  accent: "bg-accent-soft text-accent",
  danger: "bg-danger-soft text-danger",
  success: "bg-success-soft text-success",
  muted: "bg-soft text-muted",
};

const TONE_TEXT = {
  success: "text-success",
  danger: "text-danger",
  primary: "text-primary",
  secondary: "text-secondary",
  accent: "text-accent",
};

export function HeroCard({ children, className = "" }) {
  return (
    <section className={`hero-bg fade-up relative overflow-hidden rounded-3xl p-5 text-white shadow-lg shadow-primary/20 sm:p-6 ${className}`}>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute -right-12 -top-16 h-48 w-48 rounded-full border border-white/15" />
        <div className="absolute -right-2 -top-4 h-32 w-32 rounded-full border border-white/10" />
        <div className="absolute -bottom-16 -left-10 h-40 w-40 rounded-full bg-white/5" />
      </div>
      <div className="relative">{children}</div>
    </section>
  );
}

// White pill button for use on the hero card.
export function HeroButton({ href, children }) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-indigo-900 shadow-sm transition hover:bg-white/90 active:scale-[0.98]"
    >
      {children}
      <Icon name="chevronRight" className="h-4 w-4" strokeWidth={2.4} />
    </Link>
  );
}

export function SectionTitle({ title, href, moreLabel, id }) {
  return (
    <div id={id} className="flex scroll-mt-20 items-center justify-between gap-3">
      <h2 className="text-lg font-semibold">{title}</h2>
      {href && (
        <Link href={href} className="flex items-center gap-0.5 text-sm text-muted hover:text-primary">
          {moreLabel}
          <Icon name="chevronRight" className="h-4 w-4" />
        </Link>
      )}
    </div>
  );
}

// Quick-action tiles: a scrolling row on phones, a grid on wide screens.
export function QuickActions({ items, cols = "sm:grid-cols-5" }) {
  return (
    <nav className={`-mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:grid sm:overflow-visible sm:px-0 ${cols}`}>
      {items.map((item) => (
        <Link
          key={item.href + item.label}
          href={item.href}
          className="flex w-[5.5rem] shrink-0 snap-start flex-col items-center gap-2 rounded-2xl bg-surface px-2 py-3 text-center shadow-sm ring-1 ring-line transition hover:ring-primary active:scale-[0.97] sm:w-auto"
        >
          <span className={`flex h-11 w-11 items-center justify-center rounded-2xl ${TONE_ICON[item.tone ?? "primary"]}`}>
            <Icon name={item.icon} className="h-5 w-5" />
          </span>
          <span className="text-xs font-medium leading-tight">{item.label}</span>
        </Link>
      ))}
    </nav>
  );
}

// Horizontal row of cards with snap scrolling (wraps into a grid on wide screens when `grid`).
export function CardRow({ children, grid = "sm:grid-cols-3" }) {
  return (
    <div className={`-mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:grid sm:overflow-visible sm:px-0 ${grid}`}>
      {children}
    </div>
  );
}

export function IconBubble({ icon, tone = "primary", className = "h-10 w-10" }) {
  return (
    <span className={`flex shrink-0 items-center justify-center rounded-xl ${TONE_ICON[tone]} ${className}`}>
      <Icon name={icon} className="h-5 w-5" />
    </span>
  );
}

// Activity grouped by day: [{ label, items: [{ icon, tone, title, subtitle, value, valueTone, meta }] }]
export function ActivityFeed({ days, empty }) {
  if (days.length === 0) return <p className="rounded-2xl bg-surface p-4 text-sm text-muted ring-1 ring-line">{empty}</p>;
  return (
    <div className="space-y-4">
      {days.map((day) => (
        <div key={day.label}>
          <div className="mb-1.5 text-sm text-muted">{day.label}</div>
          <ul className="divide-y divide-line overflow-hidden rounded-2xl bg-surface ring-1 ring-line">
            {day.items.map((item, i) => (
              <li key={i} className="flex items-center gap-3 px-4 py-3">
                <IconBubble icon={item.icon} tone={item.tone} />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium">{item.title}</div>
                  {item.subtitle && <div className="truncate text-sm text-muted">{item.subtitle}</div>}
                </div>
                <div className="shrink-0 text-right">
                  {item.value != null && <div className={`font-semibold ${TONE_TEXT[item.valueTone] ?? ""}`}>{item.value}</div>}
                  {item.meta && <div className="text-xs text-muted">{item.meta}</div>}
                </div>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

// Groups feed items by their `date` ('YYYY-MM-DD...') with Today / Yesterday labels.
export function groupByDay(items, { today, yesterday, todayLabel, yesterdayLabel }) {
  const days = new Map();
  for (const item of items) {
    const d = item.date.slice(0, 10);
    const label = d === today ? `${d}, ${todayLabel}` : d === yesterday ? `${d}, ${yesterdayLabel}` : d;
    if (!days.has(label)) days.set(label, []);
    days.get(label).push(item);
  }
  return [...days].map(([label, list]) => ({ label, items: list }));
}
