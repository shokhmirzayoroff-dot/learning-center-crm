import Link from "next/link";
import Icon from "./icons";

// Settings-style lists: a titled group of rows, each with a tinted icon,
// title, hint and a chevron (or anything passed as `right`).

const TONES = {
  primary: "bg-primary-soft text-primary",
  secondary: "bg-secondary-soft text-secondary",
  accent: "bg-accent-soft text-accent",
  danger: "bg-danger-soft text-danger",
  success: "bg-success-soft text-success",
};

export const rowClass = "flex w-full items-center gap-3 px-4 py-3.5 text-left transition hover:bg-soft active:bg-soft";

export function RowInner({ icon, tone = "primary", title, subtitle, right }) {
  return (
    <>
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${TONES[tone]}`}>
        <Icon name={icon} className="h-5 w-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">{title}</span>
        {subtitle && <span className="block truncate text-sm text-muted">{subtitle}</span>}
      </span>
      {right ?? <Icon name="chevronRight" className="h-5 w-5 shrink-0 text-muted" />}
    </>
  );
}

export function MenuGroup({ title, children }) {
  return (
    <section className="space-y-2">
      {title && <h2 className="px-1 text-xs font-semibold uppercase tracking-wider text-muted">{title}</h2>}
      <div className="divide-y divide-line overflow-hidden rounded-2xl bg-surface shadow-sm ring-1 ring-line">{children}</div>
    </section>
  );
}

export function MenuRow({ href, ...props }) {
  return (
    <Link href={href} className={rowClass}>
      <RowInner {...props} />
    </Link>
  );
}

// Title with a round back button, for pages opened from the settings menu.
export function SubPageHeader({ title, backHref, backLabel }) {
  return (
    <div className="mb-5 flex items-center gap-3">
      <Link
        href={backHref}
        aria-label={backLabel}
        title={backLabel}
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface shadow-sm ring-1 ring-line hover:bg-soft"
      >
        <Icon name="chevronLeft" className="h-5 w-5" strokeWidth={2.2} />
      </Link>
      <h1 className="text-xl font-semibold">{title}</h1>
    </div>
  );
}
