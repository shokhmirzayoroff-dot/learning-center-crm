"use client";

import { useState, useTransition } from "react";

// Upload form for the users import; shows row errors, or the new accounts
// (with passwords made by the app, shown only this once).
export default function ImportForm({ action, labels }) {
  const [result, setResult] = useState(null);
  const [pending, startTransition] = useTransition();

  function onSubmit(event) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(async () => setResult(await action(formData)));
  }

  return (
    <div className="space-y-4">
      <form onSubmit={onSubmit} className="flex flex-wrap items-end gap-3">
        <label className="min-w-0 flex-1 basis-56 text-sm font-medium">
          {labels.file}
          <input
            type="file"
            name="file"
            required
            accept=".xlsx,.csv"
            className="mt-1 block w-full rounded-lg border border-line-strong bg-surface px-3 py-2 text-sm"
          />
        </label>
        <button type="submit" disabled={pending} className="rounded-lg bg-primary px-4 py-2 font-medium text-on-primary hover:bg-primary-hover disabled:opacity-60">
          {pending ? labels.pending : labels.submit}
        </button>
      </form>

      {result?.errors && (
        <div role="alert" className="rounded-xl bg-danger-soft p-3 text-sm text-danger">
          <p className="font-semibold">{labels.fix}</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-5">
            {result.errors.map((e, i) => <li key={i}>{e}</li>)}
          </ul>
          {result.more > 0 && <p className="mt-1">{labels.more.replace("{count}", result.more)}</p>}
        </div>
      )}

      {result?.created && (
        <div role="status" className="space-y-2">
          <p className="rounded-xl bg-success-soft px-3 py-2 text-sm font-medium text-success">{result.message}</p>
          {result.created.some((u) => u.password) && <p className="text-sm text-accent">{labels.passwordsOnce}</p>}
          <div className="overflow-x-auto rounded-xl ring-1 ring-line">
            <table className="w-full min-w-[32rem] bg-surface text-sm">
              <thead className="bg-soft text-left text-xs text-muted">
                <tr>
                  <th className="px-3 py-2 font-medium">{labels.name}</th>
                  <th className="px-3 py-2 font-medium">{labels.username}</th>
                  <th className="px-3 py-2 font-medium">{labels.password}</th>
                  <th className="px-3 py-2 font-medium">{labels.group}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {result.created.map((u) => (
                  <tr key={u.id}>
                    <td className="px-3 py-1.5"><a href={`/admin/users/${u.id}`} className="hover:underline">{u.full_name}</a> <span className="text-xs text-muted">· {labels.roles[u.role]}</span></td>
                    <td className="px-3 py-1.5 font-mono">{u.username}</td>
                    <td className="px-3 py-1.5 font-mono">{u.password ?? "—"}</td>
                    <td className="px-3 py-1.5">{u.group ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
