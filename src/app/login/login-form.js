"use client";

import { useActionState } from "react";
import { login } from "./actions";

// `labels` are the translated texts, passed from the server page.
export default function LoginForm({ labels }) {
  const [state, formAction, pending] = useActionState(login, {});

  return (
    <form action={formAction} className="mt-6 space-y-4">
      <div>
        <label htmlFor="username" className="block text-sm font-medium text-fg">
          {labels.username}
        </label>
        <input
          id="username"
          name="username"
          type="text"
          autoComplete="username"
          autoCapitalize="none"
          defaultValue={state.username ?? ""}
          required
          className="mt-1 w-full rounded-lg border border-line-strong px-3 py-2 text-base outline-none focus:border-primary focus:ring-1 focus:ring-primary"
        />
      </div>

      <div>
        <label htmlFor="password" className="block text-sm font-medium text-fg">
          {labels.password}
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className="mt-1 w-full rounded-lg border border-line-strong px-3 py-2 text-base outline-none focus:border-primary focus:ring-1 focus:ring-primary"
        />
      </div>

      {state.error && (
        <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-lg bg-primary px-4 py-2.5 font-medium text-on-primary hover:bg-primary-hover disabled:opacity-60"
      >
        {pending ? labels.submitting : labels.submit}
      </button>
    </form>
  );
}
