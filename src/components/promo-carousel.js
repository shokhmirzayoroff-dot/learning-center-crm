"use client";

import { Children, useEffect, useRef, useState } from "react";

// Sliding row of banners: swipe on phones, dots below, moves on by itself every
// few seconds (stops while the user touches it or prefers reduced motion).
export default function PromoCarousel({ children, label, interval = 6000 }) {
  const slides = Children.toArray(children);
  const ref = useRef(null);
  const [index, setIndex] = useState(0);
  const paused = useRef(false);

  const go = (i) => {
    const el = ref.current;
    if (!el) return;
    el.scrollTo({ left: i * el.clientWidth, behavior: "smooth" });
  };

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onScroll = () => setIndex(Math.round(el.scrollLeft / Math.max(el.clientWidth, 1)));
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (slides.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => {
      if (paused.current || document.hidden) return;
      const el = ref.current;
      if (!el) return;
      const current = Math.round(el.scrollLeft / Math.max(el.clientWidth, 1));
      go((current + 1) % slides.length);
    }, interval);
    return () => clearInterval(timer);
  }, [slides.length, interval]);

  if (slides.length === 0) return null;
  const hold = () => (paused.current = true);
  const release = () => (paused.current = false);

  return (
    <section aria-roledescription="carousel" aria-label={label} className="fade-up">
      <div
        ref={ref}
        onPointerEnter={hold}
        onPointerLeave={release}
        onTouchStart={hold}
        onTouchEnd={release}
        onFocus={hold}
        onBlur={release}
        className="flex snap-x snap-mandatory overflow-x-auto rounded-3xl [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {slides.map((slide, i) => (
          <div key={i} aria-roledescription="slide" aria-label={`${i + 1} / ${slides.length}`} className="w-full shrink-0 snap-center [&>*]:h-full">
            {slide}
          </div>
        ))}
      </div>
      {slides.length > 1 && (
        <div className="mt-2.5 flex justify-center gap-1.5">
          {slides.map((_, i) => (
            <button
              key={i}
              type="button"
              aria-label={`${i + 1} / ${slides.length}`}
              aria-current={i === index}
              onClick={() => go(i)}
              className={`h-1.5 rounded-full transition-all ${i === index ? "w-5 bg-primary" : "w-1.5 bg-line-strong"}`}
            />
          ))}
        </div>
      )}
    </section>
  );
}
