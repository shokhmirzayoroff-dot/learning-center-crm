"use client";

import Link from "next/link";
import { clientText } from "@/i18n/client-texts";

// Shown instead of a blank page when a signed-in page fails (e.g. the server was
// restarted or the connection dropped while the page loaded).
export default function AppError({ reset }) {
  return (
    <div className="mx-auto max-w-md space-y-3 rounded-2xl bg-surface p-6 text-center shadow-sm ring-1 ring-line">
      <h1 className="text-lg font-semibold">{clientText("errorTitle")}</h1>
      <p className="text-sm text-muted">{clientText("errorText")}</p>
      <div className="flex justify-center gap-2">
        <button type="button" onClick={() => reset()} className="rounded-lg bg-primary px-4 py-2 font-medium text-on-primary hover:bg-primary-hover">
          {clientText("retry")}
        </button>
        <Link href="/" className="rounded-lg border border-line-strong px-4 py-2 font-medium hover:bg-soft">
          {clientText("home")}
        </Link>
      </div>
    </div>
  );
}
