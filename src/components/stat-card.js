// tone: which theme colour marks the card.
const TONES = {
  primary: "border-primary text-primary",
  secondary: "border-secondary text-secondary",
  accent: "border-accent text-accent",
  danger: "border-danger text-danger",
};

export default function StatCard({ label, value, tone = "primary" }) {
  return (
    <div className={`rounded-xl border-l-4 bg-surface p-4 shadow-sm ring-1 ring-line ${TONES[tone]}`}>
      <div className="text-sm text-muted">{label}</div>
      <div className="mt-1 text-2xl font-semibold">{value}</div>
    </div>
  );
}
