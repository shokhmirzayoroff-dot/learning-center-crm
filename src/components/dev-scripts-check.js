"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

// Development only (`npm run dev`). The warning below appears by itself after a few
// seconds (pure CSS); once the page's scripts run, this component hides it.
// So it stays only when Next.js blocked its scripts, e.g. a phone opened the dev server
// by an address that is not in allowedDevOrigins (next.config.mjs): then every
// button reloads the page and nothing updates in place.
export default function DevScriptsCheck({ text }) {
  // false in the server HTML, true as soon as React runs in the browser.
  const running = useSyncExternalStore(subscribe, () => true, () => false);
  if (running) return null;
  return (
    <div role="alert" className="dev-scripts-warning">
      {text}
    </div>
  );
}
