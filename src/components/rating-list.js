import Avatar from "@/components/avatar";

const MEDAL = ["🥇", "🥈", "🥉"];

// Ranked students with their points; the current user's row is highlighted.
export default function RatingList({ rows, meId, pointsLabel }) {
  return (
    <ol className="divide-y divide-line overflow-hidden rounded-2xl bg-surface ring-1 ring-line">
      {rows.map((r) => (
        <li key={r.id} className={`flex items-center gap-3 px-3 py-2.5 ${r.id === meId ? "bg-primary-soft" : ""}`}>
          <span className="w-8 shrink-0 text-center text-sm font-semibold text-muted">{MEDAL[r.place - 1] ?? r.place}</span>
          <Avatar user={r} size="sm" />
          <span className={`min-w-0 flex-1 truncate ${r.id === meId ? "font-semibold text-primary" : ""}`}>{r.full_name}</span>
          <span className="shrink-0 text-sm font-semibold">{pointsLabel(r.points)}</span>
        </li>
      ))}
    </ol>
  );
}
