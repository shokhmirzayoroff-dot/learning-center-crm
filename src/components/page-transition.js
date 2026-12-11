"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

// Soft "fade + rise" every time the signed-in page changes.
// Uses the Web Animations API on a plain wrapper, so it:
// - works in every browser (Safari iOS, Android Chrome, desktop), Back button included;
// - never remounts the page (no lost state, no extra rendering work);
// - leaves no transform behind (the animation has no fill), so fixed sheets keep working.
// Only the page content moves: the header and bottom bar stay still.
// prefers-reduced-motion: no animation at all.
export default function PageTransition({ children }) {
  const ref = useRef(null);
  const pathname = usePathname();

  useEffect(() => {
    const el = ref.current;
    if (!el?.animate) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const animation = el.animate(
      [
        { opacity: 0, transform: "translateY(10px)" },
        { opacity: 1, transform: "none" },
      ],
      { duration: 260, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
    );
    return () => animation.cancel();
  }, [pathname]);

  return <div ref={ref}>{children}</div>;
}
