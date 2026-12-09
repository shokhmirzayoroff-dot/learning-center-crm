import Link from "next/link";
import { formatMoney } from "@/lib/format";

// Collected money per month as simple bars (no chart library).
// One series, so one hue: the chosen month is solid, the others lighter.
// Hover or focus a bar for its exact amount; tap it to open that month.
// A hidden table carries the same numbers for screen readers.
// The change against the previous month is shown only for finished months.
export default function IncomeChart({ data, month, unfinished, basePath, labels }) {
  const max = Math.max(...data.map((d) => d.collected), 1);
  const current = data.find((d) => d.month === month);
  const previous = data[data.findIndex((d) => d.month === month) - 1];
  const change = !unfinished && previous?.collected ? Math.round(((current.collected - previous.collected) / previous.collected) * 100) : null;

  return (
    <div className="rounded-2xl bg-secondary-soft/60 p-4 ring-1 ring-secondary/20">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <div className="text-sm text-muted">{labels.monthName(month)}</div>
          <div className="text-2xl font-bold tracking-tight">{labels.money(current?.collected ?? 0)}</div>
        </div>
        {unfinished && <span className="rounded-full bg-surface px-2.5 py-0.5 text-xs text-muted ring-1 ring-line">{labels.inProgress}</span>}
        {change !== null && (
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${change >= 0 ? "bg-success-soft text-success" : "bg-danger-soft text-danger"}`}>
            {change >= 0 ? "▲" : "▼"} {Math.abs(change)}% · {labels.vsPrevious}
          </span>
        )}
      </div>

      <div aria-hidden="true" className="mt-4 flex h-40 items-end gap-2 border-b border-line-strong sm:gap-4">
        {data.map((d) => {
          const active = d.month === month;
          return (
            <Link
              key={d.month}
              href={`${basePath}?month=${d.month}`}
              tabIndex={-1}
              className="group relative flex h-full flex-1 flex-col justify-end"
            >
              <span className="pointer-events-none absolute -top-1 left-1/2 z-10 hidden -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-lg bg-fg px-2 py-1 text-xs font-medium text-bg shadow-lg group-hover:block">
                {labels.monthName(d.month)}: {formatMoney(d.collected)}
              </span>
              <span
                className={`block w-full rounded-t-[4px] transition ${active ? "bg-secondary" : "bg-secondary/35 group-hover:bg-secondary/60"}`}
                style={{ height: `${Math.max((d.collected / max) * 100, d.collected ? 2 : 0)}%` }}
              />
            </Link>
          );
        })}
      </div>
      <div aria-hidden="true" className="mt-1.5 flex gap-2 sm:gap-4">
        {data.map((d) => (
          <span key={d.month} className={`flex-1 text-center text-xs ${d.month === month ? "font-semibold" : "text-muted"}`}>
            {labels.monthShort(d.month)}
          </span>
        ))}
      </div>

      <table className="sr-only">
        <caption>{labels.title}</caption>
        <tbody>
          {data.map((d) => (
            <tr key={d.month}>
              <th scope="row">{labels.monthName(d.month)}</th>
              <td>{labels.money(d.collected)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
