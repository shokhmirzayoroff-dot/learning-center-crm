// Small shared UI pieces (Server Components). Keep styling in one place.
import Link from "next/link";

export const inputClass =
  "w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-base outline-none focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900";

export function Field({ label, hint, htmlFor, children }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-1 block text-sm font-medium text-zinc-700">
        {label}
      </label>
      {children}
      {hint && <p className="mt-1 text-xs text-zinc-500">{hint}</p>}
    </div>
  );
}

export function PageHeader({ title, back, action }) {
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        {back && (
          <Link href={back.href} className="text-sm text-zinc-600 hover:text-zinc-900">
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
    <Link href={href} className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700">
      {children}
    </Link>
  );
}

export function Card({ title, children }) {
  return (
    <section className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-zinc-200">
      {title && <h2 className="mb-3 font-medium">{title}</h2>}
      {children}
    </section>
  );
}

export function StatusBadge({ active, labels }) {
  return (
    <span
      className={`rounded-full px-2 py-0.5 text-xs font-medium ${
        active ? "bg-green-50 text-green-700" : "bg-zinc-100 text-zinc-500"
      }`}
    >
      {active ? labels.active : labels.inactive}
    </span>
  );
}
