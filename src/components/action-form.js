"use client";

import { useRef, useState, useTransition } from "react";

// Form that calls a Server Action and shows its result without losing typed values.
// The action returns { error } or { message }, or redirects.
export default function ActionForm({
  action,
  submitLabel,
  pendingLabel,
  resetOnSuccess = false,
  className = "space-y-4",
  buttonClassName = "rounded-lg bg-primary px-4 py-2 font-medium text-on-primary hover:bg-primary-hover disabled:opacity-60",
  children,
}) {
  const formRef = useRef(null);
  const [result, setResult] = useState({});
  const [pending, startTransition] = useTransition();

  function onSubmit(event) {
    event.preventDefault();
    // Include the clicked submit button (name/value), e.g. status=paid.
    const formData = new FormData(event.currentTarget, event.nativeEvent.submitter);
    startTransition(async () => {
      const next = (await action(formData)) ?? {};
      setResult(next);
      if (resetOnSuccess && !next.error) formRef.current?.reset();
    });
  }

  return (
    <form ref={formRef} onSubmit={onSubmit} className={className}>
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
