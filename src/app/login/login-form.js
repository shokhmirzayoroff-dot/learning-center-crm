"use client";

import { useActionState, useState } from "react";
import { login } from "./actions";
import CrumbleText from "./crumble-text";

// `labels` are the translated texts, passed from the server page.
export default function LoginForm({ labels }) {
  const [state, formAction, pending] = useActionState(login, {});
  const [showPassword, setShowPassword] = useState(false);
  // What was typed at the last submit: React clears the form after the action,
  // so we keep a copy to draw the "crumbling" text when login/password is wrong.
  const [typed, setTyped] = useState({ username: "", password: "" });
  const crumble = state.wrong && !pending;

  const field =
    "flex items-center gap-3 rounded-2xl border border-line bg-soft px-4 transition focus-within:border-primary focus-within:bg-surface focus-within:ring-4 focus-within:ring-primary/15";
  const input = "h-13 w-full min-w-0 bg-transparent text-base outline-none placeholder:text-muted/70";

  return (
    <form
      action={formAction}
      onSubmit={(e) => {
        const form = e.currentTarget;
        setTyped({ username: form.username.value, password: form.password.value });
      }}
      className="mt-6 space-y-4"
    >
      {/* z-index: falling crumbs stay on top of the fields below them. */}
      <div className="fade-up relative z-20" style={{ animationDelay: "0.35s" }}>
        <label htmlFor="username" className="mb-1.5 block text-sm font-medium text-fg">
          {labels.username}
        </label>
        <div className={field}>
          <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0 text-muted" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <circle cx="12" cy="8" r="4" />
            <path d="M4 21a8 8 0 0 1 16 0" strokeLinecap="round" />
          </svg>
          <div className="relative min-w-0 flex-1">
            <input
              id="username"
              name="username"
              type="text"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck="false"
              placeholder={labels.usernamePlaceholder}
              defaultValue={state.username ?? ""}
              required
              className={`${input} ${crumble ? "crumbling" : ""}`}
            />
            {crumble && <CrumbleText key={state.at} text={typed.username} />}
          </div>
        </div>
      </div>

      <div className="fade-up relative z-10" style={{ animationDelay: "0.45s" }}>
        <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-fg">
          {labels.password}
        </label>
        <div className={field}>
          <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0 text-muted" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <rect x="4" y="10" width="16" height="11" rx="2.5" />
            <path d="M8 10V7a4 4 0 0 1 8 0v3" strokeLinecap="round" />
          </svg>
          <div className="relative min-w-0 flex-1">
            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder={labels.passwordPlaceholder}
              required
              className={`${input} ${crumble ? "crumbling" : ""}`}
            />
            {crumble && (
              <CrumbleText key={state.at} text={showPassword ? typed.password : "•".repeat(typed.password.length)} />
            )}
          </div>
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? labels.hidePassword : labels.showPassword}
            title={showPassword ? labels.hidePassword : labels.showPassword}
            className="-mr-2 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-muted hover:bg-surface hover:text-fg"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
              <circle cx="12" cy="12" r="3" />
              {showPassword && <path d="M4 4l16 16" />}
            </svg>
          </button>
        </div>
      </div>

      {state.error && (
        // `key` restarts the shake on every failed attempt.
        <p key={state.at} role="alert" className="shake rounded-2xl bg-danger-soft px-4 py-3 text-sm text-danger">
          {state.error}
        </p>
      )}

      <div className="fade-up pt-2" style={{ animationDelay: "0.55s" }}>
        <button
          type="submit"
          disabled={pending}
          className="group relative flex h-13 w-full items-center justify-center gap-2 overflow-hidden rounded-2xl bg-primary font-semibold text-on-primary shadow-lg shadow-primary/30 transition hover:bg-primary-hover active:scale-[0.98] disabled:opacity-70"
        >
          {pending ? (
            <span aria-hidden="true" className="h-5 w-5 animate-spin rounded-full border-2 border-current border-t-transparent" />
          ) : null}
          <span>{pending ? labels.submitting : labels.submit}</span>
          {!pending && (
            <svg viewBox="0 0 24 24" className="h-5 w-5 transition group-hover:translate-x-1" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          )}
        </button>
      </div>
    </form>
  );
}
