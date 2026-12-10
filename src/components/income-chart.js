"use client";

import { useState } from "react";

// Collected money per month as simple bars (no chart library).
// One series, so one hue: the chosen month is solid, the others lighter.
// Tapping a bar shows that month's amount right here: no page load, no jump.
// A hidden table carries the same numbers for screen readers.
// The change against the previous month is shown only for finished months.
// data: [{ month, collected, name, short, money }] (texts made on the server).
export default function IncomeChart({ data, month, currentMonth, labels }) {
  const [selected, setSelected] = useState(month);
  const index = Math.max(data.findIndex((d) => d.month === selected), 0);
  const current = data[index];
  const previous = data[index - 1];
  const unfinished = current.month >= currentMonth;
  const change = !unfinished && previous?.collected ? Math.round(((current.collected - previous.collected) / previous.collected) * 100) : null;
  const max = Math.max(...data.map((d) => d.collected), 1);

  return (
    <div className="rounded-2xl bg-secondary-soft/60 p-4 ring-1 ring-secondary/20">
      <div className="flex flex-wrap items-baseline justify-between gap-2" aria-live="polite">
        <div>
          <div className="text-sm text-muted">{current.name}</div>
          <div className="text-2xl font-bold tracking-tight">{current.money}</div>
        </div>
        {unfinished && <span className="rounded-full bg-surface px-2.5 py-0.5 text-xs text-muted ring-1 ring-line">{labels.inProgress}</span>}
        {change !== null && (
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${change >= 0 ? "bg-success-soft text-success" : "bg-danger-soft text-danger"}`}>
            {change >= 0 ? "▲" : "▼"} {Math.abs(change)}% · {labels.vsPrevious}
          </span>
        )}
      </div>

      <div className="mt-4 flex h-40 items-end gap-2 border-b border-line-strong sm:gap-4">
        {data.map((d) => {
          const active = d.month === current.month;
          return (
            <button
              key={d.month}
              type="button"
              onClick={() => setSelected(d.month)}
              aria-pressed={active}
              aria-label={`${d.name}: ${d.money}`}
              className="group relative flex h-full flex-1 touch-manipulation flex-col justify-end"
            >
              <span
                className={`block w-full rounded-t-[4px] transition ${active ? "bg-secondary" : "bg-secondary/35 group-hover:bg-secondary/60"}`}
                style={{ height: `${Math.max((d.collected / max) * 100, d.collected ? 2 : 0)}%` }}
              />
            </button>
          );
        })}
      </div>
      <div aria-hidden="true" className="mt-1.5 flex gap-2 sm:gap-4">
        {data.map((d) => (
          <button
            key={d.month}
            type="button"
            tabIndex={-1}
            onClick={() => setSelected(d.month)}
            className={`flex-1 touch-manipulation text-center text-xs ${d.month === current.month ? "font-semibold" : "text-muted"}`}
          >
            {d.short}
          </button>
        ))}
      </div>

      <table className="sr-only">
        <caption>{labels.title}</caption>
        <tbody>
          {data.map((d) => (
            <tr key={d.month}>
              <th scope="row">{d.name}</th>
              <td>{d.money}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
