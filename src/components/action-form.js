"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { clientText } from "@/i18n/client-texts";

// Typed-in values of a form with a `draft` key are kept in sessionStorage until the
// form is saved. On phones, opening the camera / photo library / file picker can make
// the browser reload the page; the text typed before that comes back instead of being lost.
// Files, hidden inputs and passwords are never stored.
const SKIP_TYPES = new Set(["file", "hidden", "password", "submit", "button"]);
const draftName = (key) => `draft:${key}`;

function readDraft(form, key) {
  let saved;
  try {
    saved = JSON.parse(sessionStorage.getItem(draftName(key)) ?? "null");
  } catch {
    return;
  }
  if (!saved) return;
  for (const el of form.elements) {
    if (!el.name || SKIP_TYPES.has(el.type) || !(el.name in saved)) continue;
    const value = saved[el.name];
    if (el.type === "radio") el.checked = el.value === value;
    else if (el.type === "checkbox") el.checked = value === true;
    else el.value = value;
  }
}

function writeDraft(form, key) {
  const values = {};
  for (const el of form.elements) {
    if (!el.name || SKIP_TYPES.has(el.type)) continue;
    if (el.type === "radio") {
      if (el.checked) values[el.name] = el.value;
    } else if (el.type === "checkbox") {
      values[el.name] = el.checked;
    } else {
      values[el.name] = el.value;
    }
  }
  try {
    sessionStorage.setItem(draftName(key), JSON.stringify(values));
  } catch {
    // Storage full or blocked (private mode): the form still works, only without a draft.
  }
}

function clearDraft(key) {
  try {
    sessionStorage.removeItem(draftName(key));
  } catch {}
}

// Form that calls a Server Action and shows its result without losing typed values.
// The action returns { error } or { message }, or redirects.
export default function ActionForm({
  action,
  submitLabel,
  pendingLabel,
  resetOnSuccess = false,
  draft,
  confirm,
  className = "space-y-4",
  buttonClassName = "rounded-lg bg-primary px-4 py-2 font-medium text-on-primary hover:bg-primary-hover disabled:opacity-60",
  children,
}) {
  const formRef = useRef(null);
  const [result, setResult] = useState({});
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (draft && formRef.current) readDraft(formRef.current, draft);
  }, [draft]);

  function onChange() {
    if (draft && formRef.current) writeDraft(formRef.current, draft);
  }

  function onSubmit(event) {
    event.preventDefault();
    // `confirm`: ask first (the phone's own dialog), for steps that are hard to undo.
    if (confirm && !window.confirm(confirm)) return;
    // Include the clicked submit button (name/value), e.g. status=paid.
    const formData = new FormData(event.currentTarget, event.nativeEvent.submitter);
    // Cleared now, because an action that redirects never returns here.
    if (draft) clearDraft(draft);
    startTransition(async () => {
      let next;
      try {
        next = (await action(formData)) ?? {};
      } catch (error) {
        // Redirects and other Next.js signals must go on.
        if (typeof error?.digest === "string" && error.digest.startsWith("NEXT_")) throw error;
        // Weak phone signal / offline: keep the page and the typed values, say what happened.
        if (!navigator.onLine || error instanceof TypeError) next = { error: clientText("offline") };
        else throw error;
      }
      setResult(next);
      if (next.error) {
        if (draft && formRef.current) writeDraft(formRef.current, draft);
      } else if (resetOnSuccess) {
        formRef.current?.reset();
      }
    });
  }

  return (
    // `action` is set too, so the form still saves (with a normal page load) if the
    // page's scripts never started, e.g. a phone that opened the dev server by an address
    // Next.js blocks. With scripts running, onSubmit handles it and nothing reloads.
    <form ref={formRef} action={action} onSubmit={onSubmit} onInput={draft ? onChange : undefined} onChange={draft ? onChange : undefined} className={className}>
      {children}
      {result.error && (
        <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">
          {result.error}
        </p>
      )}
      {result.message && (
        <p role="status" className="rounded-lg bg-success-soft px-3 py-2 text-sm text-success">
          {result.message}
        </p>
      )}
      {submitLabel && (
        <button type="submit" disabled={pending} className={buttonClassName}>
          {pending ? pendingLabel ?? submitLabel : submitLabel}
        </button>
      )}
    </form>
  );
}
