import Link from "next/link";

// Staff switch between home banners and events.
export default function PromoTabs({ active, t }) {
  const tabs = [
    { key: "promos", href: "/admin/promos", label: t("promos.title") },
    { key: "events", href: "/admin/events", label: t("events.title") },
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
