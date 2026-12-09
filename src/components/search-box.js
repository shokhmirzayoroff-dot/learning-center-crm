"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import Icon from "./icons";

// Search field that updates the results while you type (after a short pause).
// It is a normal GET form too, so Enter works and the URL can be shared.
export default function SearchBox({ initial, placeholder, clearLabel, submitLabel, autoFocus = true }) {
  const router = useRouter();
  const pathname = usePathname();
  const [value, setValue] = useState(initial);
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const timer = setTimeout(() => {
      const q = value.trim();
      router.replace(q ? `${pathname}?q=${encodeURIComponent(q)}` : pathname, { scroll: false });
    }, 300);
    return () => clearTimeout(timer);
  }, [value, pathname, router]);

  return (
    <form role="search" action={pathname} className="flex items-center gap-2 rounded-2xl bg-surface px-4 shadow-sm ring-1 ring-line focus-within:ring-2 focus-within:ring-primary">
      <Icon name="search" className="h-5 w-5 shrink-0 text-muted" />
      <input
        type="search"
        name="q"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder={placeholder}
        aria-label={submitLabel}
        autoFocus={autoFocus}
        autoComplete="off"
        className="h-13 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted/70 [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <button
          type="button"
          onClick={() => setValue("")}
          aria-label={clearLabel}
          className="flex h-8 w-8 items-center justify-center rounded-full bg-soft text-muted hover:text-fg"
        >
          <Icon name="close" className="h-4 w-4" strokeWidth={2.4} />
        </button>
      )}
    </form>
  );
}
