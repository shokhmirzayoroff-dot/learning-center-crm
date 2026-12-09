"use client";

// Opens the browser's print dialog (also "Save as PDF").
export default function PrintButton({ label }) {
  return (
    <button type="button" onClick={() => window.print()} className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-on-primary hover:bg-primary-hover">
      {label}
    </button>
  );
}
