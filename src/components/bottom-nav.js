"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Icon from "./icons";

// Floating tab bar at the bottom of the screen on phones (hidden on wide screens,
// where the header menu is used). Links with a #section never show as active.
export default function BottomNav({ links, label }) {
  const pathname = usePathname();
  return (
    <nav
      aria-label={label}
      className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 md:hidden"
    >
      <ul className="mx-auto flex max-w-md items-stretch justify-around gap-1 rounded-[1.75rem] bg-surface/90 p-1.5 shadow-xl shadow-black/10 ring-1 ring-line backdrop-blur-md">
        {links.map(({ href, label: text, icon, exact }) => {
          const active = !href.includes("#") && (exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`));
          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex flex-col items-center gap-0.5 rounded-[1.25rem] px-1 py-2 text-[10.5px] font-medium leading-tight transition active:scale-95 ${
                  active ? "bg-primary-soft text-primary" : "text-muted hover:text-fg"
                }`}
              >
                <Icon name={icon} className="h-5 w-5" strokeWidth={active ? 2.2 : 1.8} />
                <span className="max-w-full truncate">{text}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
