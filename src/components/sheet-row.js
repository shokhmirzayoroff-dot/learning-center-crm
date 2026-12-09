"use client";

import { useRef } from "react";
import Icon from "./icons";
import { RowInner, rowClass } from "./menu";

// A menu row that opens a panel with choices: slides up from the bottom on phones,
// a centred box on wide screens. Uses the native <dialog>, so no library is needed.
// The panel closes itself when one of its forms is submitted.
export default function SheetRow({ sheetTitle, closeLabel, children, ...row }) {
  const dialog = useRef(null);

  return (
    <>
      <button type="button" onClick={() => dialog.current?.showModal()} className={rowClass}>
        <RowInner {...row} />
      </button>
      <dialog
        ref={dialog}
        aria-label={sheetTitle}
        onClick={(e) => e.target === dialog.current && dialog.current.close()}
        onSubmitCapture={() => dialog.current?.close()}
        className="sheet-in m-0 mt-auto w-full max-w-none rounded-t-[1.75rem] bg-surface p-0 text-fg shadow-2xl backdrop:bg-black/45 backdrop:backdrop-blur-[2px] md:m-auto md:max-w-sm md:rounded-[1.75rem]"
      >
        <div className="px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-3">
          <div aria-hidden="true" className="mx-auto mb-3 h-1 w-10 rounded-full bg-line-strong md:hidden" />
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-lg font-semibold">{sheetTitle}</h2>
            <button
              type="button"
              onClick={() => dialog.current?.close()}
              aria-label={closeLabel}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-soft text-muted hover:text-fg"
            >
              <Icon name="close" className="h-4 w-4" strokeWidth={2.4} />
            </button>
          </div>
          {children}
        </div>
      </dialog>
    </>
  );
}

// One choice inside a sheet: a submit button with a round check mark.
export function SheetOption({ name, value, selected, badge, label }) {
  return (
    <button
      type="submit"
      name={name}
      value={value}
      aria-pressed={selected}
      className={`flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-left transition hover:bg-soft ${selected ? "bg-primary-soft" : ""}`}
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-soft text-sm font-bold">{badge}</span>
      <span className="flex-1 font-medium">{label}</span>
      <span
        aria-hidden="true"
        className={`flex h-6 w-6 items-center justify-center rounded-full ${selected ? "bg-primary text-on-primary" : "ring-2 ring-line-strong"}`}
      >
        {selected && <Icon name="check" className="h-4 w-4" strokeWidth={3} />}
      </span>
    </button>
  );
}
