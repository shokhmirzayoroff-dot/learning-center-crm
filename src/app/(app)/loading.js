// Shown at once when a page is opened, until it arrives: on a slow phone
// connection the tap gives instant feedback instead of seeming to do nothing.
export default function Loading() {
  return (
    <div className="animate-pulse space-y-4" aria-hidden="true">
      <div className="h-7 w-48 rounded-lg bg-soft" />
      <div className="h-28 rounded-2xl bg-soft" />
      <div className="grid grid-cols-2 gap-3">
        <div className="h-20 rounded-2xl bg-soft" />
        <div className="h-20 rounded-2xl bg-soft" />
      </div>
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-16 rounded-2xl bg-soft" />
      ))}
    </div>
  );
}
