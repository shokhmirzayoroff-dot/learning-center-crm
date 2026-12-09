"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import Icon from "../icons";
import Sheet, { SheetButton } from "./sheet";
import { moveNoteAction, pinNoteAction, trashNoteAction } from "@/app/(app)/notes/actions";

const ACTIONS_WIDTH = 148; // two round buttons revealed by a swipe to the left
const PIN_DISTANCE = 90; // a swipe to the right this far pins / unpins

// One note in the list. Phones: swipe left for "move" and "delete", swipe right
// to pin, press and hold for all actions. Mouse: the "…" button.
export default function NoteRow({ note, folders, labels }) {
  const [offset, setOffset] = useState(0);
  const [dragging, setDragging] = useState(false);
  const start = useRef(null);
  const hold = useRef(null);
  const sheet = useRef(null);
  const pinForm = useRef(null);
  const opened = offset <= -ACTIONS_WIDTH + 1;

  const openSheet = () => {
    setOffset(0);
    sheet.current?.showModal();
  };

  function onTouchStart(e) {
    const t = e.touches[0];
    start.current = { x: t.clientX, y: t.clientY, base: offset, axis: null };
    hold.current = setTimeout(() => {
      start.current = null;
      navigator.vibrate?.(10);
      openSheet();
    }, 550);
  }
  function onTouchMove(e) {
    const s = start.current;
    if (!s) return;
    const t = e.touches[0];
    const dx = t.clientX - s.x;
    const dy = t.clientY - s.y;
    if (Math.abs(dx) > 6 || Math.abs(dy) > 6) clearTimeout(hold.current);
    if (!s.axis && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) s.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
    if (s.axis !== "x") return;
    setDragging(true);
    setOffset(Math.max(-ACTIONS_WIDTH - 30, Math.min(PIN_DISTANCE + 30, s.base + dx)));
  }
  function onTouchEnd() {
    clearTimeout(hold.current);
    if (!start.current) return;
    start.current = null;
    setDragging(false);
    if (offset >= PIN_DISTANCE) {
      pinForm.current?.requestSubmit();
      setOffset(0);
    } else setOffset(offset < -60 ? -ACTIONS_WIDTH : 0);
  }

  const pinLabel = note.pinned ? labels.unpin : labels.pin;
  return (
    <li className="relative overflow-hidden" onContextMenu={(e) => { e.preventDefault(); openSheet(); }}>
      {/* Behind the row: pin on the left, move + delete on the right */}
      <div aria-hidden={!opened} className="absolute inset-y-0 left-0 flex items-center bg-accent px-6 text-on-primary" style={{ width: Math.max(0, offset) }}>
        {offset > 30 && <Icon name="pin" className="h-6 w-6" />}
      </div>
      <div className="absolute inset-y-0 right-0 flex" style={{ width: ACTIONS_WIDTH }}>
        <button type="button" tabIndex={opened ? 0 : -1} onClick={openSheet} className="flex flex-1 flex-col items-center justify-center gap-1 bg-primary text-xs font-medium text-on-primary">
          <Icon name="folder" className="h-5 w-5" /> {labels.move}
        </button>
        <form action={trashNoteAction} className="flex flex-1">
          <input type="hidden" name="id" value={note.id} />
          <button type="submit" tabIndex={opened ? 0 : -1} className="flex flex-1 flex-col items-center justify-center gap-1 bg-danger text-xs font-medium text-on-primary">
            <Icon name="trash" className="h-5 w-5" /> {labels.delete}
          </button>
        </form>
      </div>

      <div
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
        onTouchCancel={onTouchEnd}
        style={{ transform: `translateX(${offset}px)`, transition: dragging ? "none" : "transform 0.2s ease-out" }}
        className="relative flex items-center bg-surface"
      >
        <Link
          href={`/notes/${note.id}`}
          onClick={(e) => {
            if (offset !== 0) {
              e.preventDefault();
              setOffset(0);
            }
          }}
          draggable={false}
          className="min-w-0 flex-1 select-none px-4 py-3 [-webkit-touch-callout:none]"
        >
          <span className="flex items-center gap-1.5 font-semibold">
            {!!note.pinned && <Icon name="pin" className="h-3.5 w-3.5 shrink-0 text-accent" strokeWidth={2.2} />}
            <span className="truncate">{note.title || labels.untitled}</span>
          </span>
          <span className="mt-0.5 flex gap-2 text-sm">
            <span className="shrink-0 text-fg/80">{note.when}</span>
            <span className="truncate text-muted">{note.preview || (note.has_image ? labels.photo : labels.noText)}</span>
          </span>
          {note.folderName && (
            <span className="mt-0.5 flex items-center gap-1 text-xs text-muted">
              <Icon name="folder" className="h-3.5 w-3.5" /> {note.folderName}
            </span>
          )}
        </Link>
        <button type="button" onClick={openSheet} aria-label={labels.actions} className="mr-2 hidden h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted hover:bg-soft hover:text-fg md:flex">
          <Icon name="more" className="h-5 w-5" strokeWidth={3} />
        </button>
      </div>

      <form ref={pinForm} action={pinNoteAction} className="hidden">
        <input type="hidden" name="id" value={note.id} />
        <input type="hidden" name="pinned" value={note.pinned ? "0" : "1"} />
      </form>

      <Sheet dialogRef={sheet} trigger={null} title={note.title || labels.untitled} closeLabel={labels.close}>
        <form action={pinNoteAction}>
          <input type="hidden" name="id" value={note.id} />
          <input type="hidden" name="pinned" value={note.pinned ? "0" : "1"} />
          <SheetButton type="submit" icon="pin" label={pinLabel} />
        </form>
        <p className="mt-2 px-3 text-xs font-semibold uppercase tracking-wider text-muted">{labels.moveTo}</p>
        <form action={moveNoteAction} className="max-h-60 overflow-y-auto">
          <input type="hidden" name="id" value={note.id} />
          {[{ id: "", name: labels.noFolder }, ...folders].map((f) => {
            const here = String(note.folder_id ?? "") === String(f.id);
            return (
              <SheetButton key={f.id} type="submit" name="folder_id" value={f.id} disabled={here} icon="folder" label={here ? `${f.name} ✓` : f.name} tone={here ? "primary" : "fg"} />
            );
          })}
        </form>
        <form action={trashNoteAction} className="mt-2 border-t border-line pt-2">
          <input type="hidden" name="id" value={note.id} />
          <SheetButton type="submit" icon="trash" label={labels.delete} tone="danger" />
        </form>
      </Sheet>
    </li>
  );
}
