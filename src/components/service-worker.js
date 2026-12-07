"use client";

import { useEffect } from "react";

// Registers /sw.js in production builds (in dev it would cache stale files).
export default function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" });
    }
  }, []);
  return null;
}
