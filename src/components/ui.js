// Small shared UI pieces (Server Components). Keep styling in one place.
import Link from "next/link";

export const inputClass =
  "w-full rounded-lg border border-line-strong bg-surface px-3 py-2 text-base outline-none focus:border-primary focus:ring-1 focus:ring-primary";

export const smallButton =
  "rounded-lg bg-primary px-3 py-2 text-sm font-medium text-on-primary hover:bg-primary-hover disabled:opacity-60";

export const removeButton = "rounded-lg px-2 py-1 text-sm text-danger hover:bg-danger-soft";

export function Field({ label, hint, htmlFor, children }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-1 block text-sm font-medium text-fg">
        {label}
      </label>
      {children}
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
}

export function PageHeader({ title, back, action }) {
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        {back && (
          <Link href={back.href} className="text-sm text-muted hover:text-fg">
            ← {back.label}
          </Link>
        )}
        <h1 className="text-xl font-semibold">{title}</h1>
      </div>
      {action}
    </div>
  );
}

export function ButtonLink({ href, children }) {
  return (
    <Link href={href} className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-on-primary hover:bg-primary-hover">
      {children}
    </Link>
  );
}

export function Card({ title, children }) {
  return (
    <section className="rounded-xl bg-surface p-4 shadow-sm ring-1 ring-line">
      {title && <h2 className="mb-3 font-medium">{title}</h2>}
      {children}
    </section>
  );
}

export function StatusBadge({ active, labels }) {
  return (
    <span
      className={`rounded-full px-2 py-0.5 text-xs font-medium ${
        active ? "bg-success-soft text-success" : "bg-soft text-muted"
      }`}
    >
      {active ? labels.active : labels.inactive}
    </span>
  );
}
