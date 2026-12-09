// Placeholder rows while notices load (soft pulsing shapes).
export default function Loading() {
  return (
    <div className="mx-auto max-w-2xl animate-pulse space-y-3" aria-hidden="true">
      <div className="h-7 w-48 rounded-lg bg-soft" />
      <div className="h-11 rounded-2xl bg-soft" />
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="flex gap-3 rounded-2xl bg-surface p-4 ring-1 ring-line">
          <div className="h-11 w-11 rounded-2xl bg-soft" />
          <div className="flex-1 space-y-2 py-1">
            <div className="h-3 w-20 rounded bg-soft" />
            <div className="h-4 w-4/5 rounded bg-soft" />
          </div>
        </div>
      ))}
    </div>
  );
}
