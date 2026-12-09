import Icon from "../icons";
import NoteRow from "./note-row";
import { newNoteAction } from "@/app/(app)/notes/actions";

// Sections of note rows ("Pinned", "Today", ...), shared by search and folders.
export function NoteSections({ sections, folders, labels, empty }) {
  if (!sections.length) return <p className="py-16 text-center text-muted">{empty}</p>;
  return sections.map((s) => (
    <section key={s.key} className="space-y-2">
      {s.title && <h2 className="px-1 text-sm font-semibold">{s.title}</h2>}
      <ul className="divide-y divide-line overflow-hidden rounded-2xl bg-surface shadow-sm ring-1 ring-line">
        {s.notes.map((n) => (
          <NoteRow key={n.id} note={n} folders={folders} labels={labels} />
        ))}
      </ul>
    </section>
  ));
}

// Fixed bar above the phone tab bar (bottom of the page on wide screens):
// note count in the middle, compose button on the right.
export function ComposeBar({ label, count, folderId = "" }) {
  return (
    <div className="fixed inset-x-0 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-20 md:bottom-6">
      <div className="mx-auto flex max-w-xl items-center justify-between px-4">
        <span />
        {count && <span className="rounded-full bg-surface/90 px-3 py-1 text-xs text-muted shadow-sm ring-1 ring-line backdrop-blur">{count}</span>}
        <form action={newNoteAction}>
          <input type="hidden" name="folder_id" value={folderId} />
          <button type="submit" aria-label={label} title={label} className="flex h-14 w-14 items-center justify-center rounded-full bg-accent text-on-primary shadow-lg transition hover:opacity-90 active:scale-95">
            <Icon name="compose" className="h-6 w-6" strokeWidth={2.2} />
          </button>
        </form>
      </div>
    </div>
  );
}
