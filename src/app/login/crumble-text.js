"use client";

import { useState } from "react";

// The typed text "breaks" into single characters that tremble, then fall down
// and fade out, like crumbs. Drawn over an (already cleared) input with the
// same font, so it looks like the text itself falls apart.
// Mount it with a new `key` for every failed attempt.
export default function CrumbleText({ text }) {
  // Random fall per character, picked once when it mounts.
  const [pieces] = useState(() =>
    Array.from(text).slice(0, 40).map((char, i) => ({
      char,
      style: {
        "--dx": `${(Math.random() - 0.5) * 50}px`,
        "--dy": `${70 + Math.random() * 90}px`,
        "--rot": `${(Math.random() - 0.5) * 220}deg`,
        animationDelay: `${120 + i * 22 + Math.random() * 60}ms`,
      },
    })),
  );
  if (pieces.length === 0) return null;

  return (
    <span aria-hidden="true" className="crumble pointer-events-none absolute inset-0 flex items-center whitespace-pre text-base text-fg">
      {pieces.map((p, i) => (
        <span key={i} className="crumble-piece" style={p.style}>
          {p.char}
        </span>
      ))}
    </span>
  );
}
