import Link from "next/link";

// Super admin switch between the money report and the teaching reports.
export default function ReportTabs({ active, t }) {
  const tabs = [
    { key: "money", href: "/super-admin/reports", label: t("insights.moneyTab") },
    { key: "insights", href: "/admin/insights", label: t("insights.title") },
  ];
  return (
    <nav className="inline-flex rounded-xl bg-soft p-1 ring-1 ring-line">
      {tabs.map((tab) => (
        <Link
          key={tab.key}
          href={tab.href}
          className={`rounded-lg px-3 py-1.5 text-sm font-medium ${tab.key === active ? "bg-surface text-primary shadow-sm" : "text-muted hover:text-fg"}`}
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}
