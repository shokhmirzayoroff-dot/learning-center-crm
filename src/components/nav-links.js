"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

// Row of links that highlights the current section (header menu, tabs).
export default function NavLinks({ links, className = "mx-auto flex max-w-5xl gap-1 overflow-x-auto px-4 pb-2 text-sm" }) {
  const pathname = usePathname();
  return (
    <nav className={className}>
      {links.map(({ href, label, exact }) => {
        const active = exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`whitespace-nowrap rounded-lg px-3 py-1.5 font-medium ${
              active ? "bg-primary-soft text-primary" : "text-muted hover:bg-soft hover:text-fg"
            }`}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
