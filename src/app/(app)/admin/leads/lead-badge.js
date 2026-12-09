export const LEAD_BADGE = {
  new: "bg-primary-soft text-primary",
  contacted: "bg-accent-soft text-accent",
  trial: "bg-secondary-soft text-secondary",
  won: "bg-success-soft text-success",
  lost: "bg-soft text-muted",
};

export function LeadBadge({ status, t }) {
  return (
    <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${LEAD_BADGE[status]}`}>
      {t(`leads.statuses.${status}`)}
    </span>
  );
}
