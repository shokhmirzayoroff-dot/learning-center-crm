"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

// "Install app" helper: a button where the browser supports it (Android, desktop Chrome/Edge),
// otherwise a short hint (iOS Safari: Share → Add to Home Screen).
let justInstalled = false;

function subscribe(onChange) {
  const handler = () => {
    justInstalled = true;
    onChange();
  };
  window.addEventListener("appinstalled", handler);
  return () => window.removeEventListener("appinstalled", handler);
}

function getMode() {
  if (justInstalled || navigator.standalone || window.matchMedia("(display-mode: standalone)").matches) return "installed";
  return /iphone|ipad|ipod/i.test(navigator.userAgent) ? "ios" : "other";
}

export default function InstallApp({ labels }) {
  const mode = useSyncExternalStore(subscribe, getMode, () => "other");
  const [prompt, setPrompt] = useState(null);

  useEffect(() => {
    const onPrompt = (event) => {
      event.preventDefault();
      setPrompt(event);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);

  if (mode === "installed") return <p className="text-sm text-success">{labels.installed}</p>;
  if (prompt) {
    return (
      <button
        type="button"
        onClick={async () => {
          prompt.prompt();
          await prompt.userChoice;
          setPrompt(null);
        }}
        className="rounded-lg bg-primary px-4 py-2 font-medium text-on-primary hover:bg-primary-hover"
      >
        {labels.button}
      </button>
    );
  }
  return <p className="text-sm text-muted">{labels[mode]}</p>;
}
