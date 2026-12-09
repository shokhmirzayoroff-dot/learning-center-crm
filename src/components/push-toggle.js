"use client";

import { useEffect, useState } from "react";
import Icon from "@/components/icons";
import { removePushAction, savePushAction, testPushAction } from "@/app/push/actions";

// Turns phone / browser notifications on or off for this device.
// variant "settings": full control (on/off + test). variant "card": a one-time
// invitation on the home screen, hidden once answered or dismissed.
// iPhone: works only after the app is added to the home screen (iOS 16.4+).

// Web Push wants the public key as bytes.
function keyBytes(base64) {
  const padded = (base64 + "=".repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(padded), (c) => c.charCodeAt(0));
}

async function registration() {
  return (await navigator.serviceWorker.getRegistration("/")) ?? navigator.serviceWorker.register("/sw.js", { scope: "/" });
}

const DISMISS_KEY = "pushPromptDismissed";

export default function PushToggle({ publicKey, labels, variant = "settings" }) {
  // checking | unsupported | ios | denied | off | on
  const [state, setState] = useState("checking");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState(null);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    (async () => {
      const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
      if (variant === "card" && localStorage.getItem(DISMISS_KEY)) setHidden(true);
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
        setState(ios ? "ios" : "unsupported");
        return;
      }
      if (Notification.permission === "denied") return setState("denied");
      const sub = await (await registration()).pushManager.getSubscription();
      if (sub) {
        await savePushAction(sub.toJSON()); // keep it linked to whoever is signed in
        setState("on");
      } else {
        setState("off");
      }
    })().catch(() => setState("unsupported"));
  }, [variant]);

  async function enable() {
    setBusy(true);
    setNote(null);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setState(permission === "denied" ? "denied" : "off");
        return;
      }
      const reg = await registration();
      await navigator.serviceWorker.ready;
      const sub =
        (await reg.pushManager.getSubscription()) ??
        (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(publicKey) }));
      const { ok } = await savePushAction(sub.toJSON());
      setState(ok ? "on" : "off");
      if (!ok) setNote({ error: labels.failed });
    } catch {
      setNote({ error: labels.failed });
    } finally {
      setBusy(false);
    }
  }

  async function disable() {
    setBusy(true);
    setNote(null);
    try {
      const sub = await (await registration()).pushManager.getSubscription();
      if (sub) {
        await removePushAction(sub.endpoint);
        await sub.unsubscribe();
      }
      setState("off");
    } finally {
      setBusy(false);
    }
  }

  async function test() {
    setBusy(true);
    setNote(await testPushAction());
    setBusy(false);
  }

  const button = "inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold transition active:scale-[0.98] disabled:opacity-60";

  if (variant === "card") {
    // On iPhone Safari the card explains how to install first (push needs it).
    if (hidden || (state !== "off" && state !== "ios")) return null;
    return (
      <section className="fade-up flex items-start gap-3 rounded-2xl bg-primary-soft p-4 ring-1 ring-primary/20">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-on-primary">
          <Icon name="bell" className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{labels.cardTitle}</p>
          <p className="mt-0.5 text-sm text-muted">{state === "ios" ? labels.ios : labels.cardText}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {state === "off" && (
              <button type="button" onClick={enable} disabled={busy} className={`${button} bg-primary text-on-primary`}>
                {labels.enable}
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                localStorage.setItem(DISMISS_KEY, "1");
                setHidden(true);
              }}
              className={`${button} text-muted hover:bg-surface`}
            >
              {labels.later}
            </button>
          </div>
          {note?.error && <p className="mt-2 text-sm text-danger">{note.error}</p>}
        </div>
      </section>
    );
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted">{labels.explain}</p>
      {state === "checking" && <p className="text-sm text-muted">…</p>}
      {state === "unsupported" && <p className="text-sm text-muted">{labels.unsupported}</p>}
      {state === "ios" && <p className="rounded-xl bg-accent-soft px-3 py-2 text-sm text-accent">{labels.ios}</p>}
      {state === "denied" && <p className="rounded-xl bg-danger-soft px-3 py-2 text-sm text-danger">{labels.denied}</p>}
      {state === "off" && (
        <button type="button" onClick={enable} disabled={busy} className={`${button} bg-primary text-on-primary`}>
          <Icon name="bell" className="h-4 w-4" /> {labels.enable}
        </button>
      )}
      {state === "on" && (
        <>
          <p className="flex items-center gap-1.5 text-sm font-medium text-success">
            <Icon name="checkCircle" className="h-4 w-4" /> {labels.on}
          </p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={test} disabled={busy} className={`${button} bg-primary text-on-primary`}>
              {labels.test}
            </button>
            <button type="button" onClick={disable} disabled={busy} className={`${button} border border-line-strong hover:bg-soft`}>
              {labels.disable}
            </button>
          </div>
        </>
      )}
      {note?.message && <p className="text-sm text-success">{note.message}</p>}
      {note?.error && <p className="text-sm text-danger">{note.error}</p>}
    </div>
  );
}
