import { SubPageHeader } from "@/components/menu";

// Small pieces shared by the student's home and its sub-pages.
const BADGE = {
  paid: "bg-success-soft text-success",
  partial: "bg-secondary-soft text-secondary",
  debt: "bg-danger-soft text-danger",
  pending: "bg-accent-soft text-accent",
  present: "bg-success-soft text-success",
  late: "bg-accent-soft text-accent",
  absent: "bg-danger-soft text-danger",
};

export function Badge({ kind, children }) {
  return (
    <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${BADGE[kind] ?? "bg-soft text-muted"}`}>
      {children}
    </span>
  );
}

export function Empty({ children }) {
  return <p className="rounded-2xl bg-surface px-4 py-3 text-sm text-muted ring-1 ring-line">{children}</p>;
}

// Page frame for /student/* sub-pages: back to home + title.
export function StudentSubPage({ title, backLabel, children }) {
  return (
    <div className="mx-auto max-w-3xl">
      <SubPageHeader title={title} backHref="/student" backLabel={backLabel} />
      <div className="space-y-5">{children}</div>
    </div>
  );
}

// List card with soft tint and dividers.
export function ListCard({ tone = "primary", children }) {
  const tones = {
    primary: "bg-primary-soft/50 ring-primary/20",
    secondary: "bg-secondary-soft/50 ring-secondary/20",
    accent: "bg-accent-soft/50 ring-accent/20",
  };
  return (
    <ul className={`divide-y divide-line overflow-hidden rounded-2xl p-1 ring-1 ${tones[tone]}`}>{children}</ul>
  );
}
