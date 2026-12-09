"use client";

import { useRef } from "react";
import Icon from "../icons";

// A panel that slides up from the bottom on phones (a centred box on wide
// screens), opened by its trigger button. Native <dialog>, no library.
// Submitting a form inside closes it.
export default function Sheet({ title, closeLabel, triggerLabel, triggerClassName, trigger, children, dialogRef }) {
  const own = useRef(null);
  const dialog = dialogRef ?? own;
  const close = () => dialog.current?.close();
  return (
    <>
      {trigger !== null && (
        <button type="button" onClick={() => dialog.current?.showModal()} aria-label={triggerLabel} className={triggerClassName}>
          {trigger}
        </button>
      )}
      <dialog
        ref={dialog}
        aria-label={title}
        onClick={(e) => e.target === dialog.current && close()}
        onSubmitCapture={close}
        className="sheet-in m-0 mt-auto max-h-[85dvh] w-full max-w-none rounded-t-[1.75rem] bg-surface p-0 text-fg shadow-2xl backdrop:bg-black/45 backdrop:backdrop-blur-[2px] md:m-auto md:max-w-sm md:rounded-[1.75rem]"
      >
        <div className="px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-3">
          <div aria-hidden="true" className="mx-auto mb-3 h-1 w-10 rounded-full bg-line-strong md:hidden" />
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="min-w-0 truncate text-lg font-semibold">{title}</h2>
            <button type="button" onClick={close} aria-label={closeLabel} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-soft text-muted hover:text-fg">
              <Icon name="close" className="h-4 w-4" strokeWidth={2.4} />
            </button>
          </div>
          {children}
        </div>
      </dialog>
    </>
  );
}

// A full-width row button inside a sheet.
export function SheetButton({ icon, label, tone = "fg", ...props }) {
  const color = tone === "danger" ? "text-danger" : tone === "primary" ? "text-primary" : "text-fg";
  return (
    <button {...props} className={`flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-left font-medium transition hover:bg-soft active:bg-soft ${color}`}>
      <Icon name={icon} className="h-5 w-5 shrink-0" />
      <span className="min-w-0 flex-1 truncate">{label}</span>
    </button>
  );
}
