import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { toId } from "@/lib/format";
import { localDateTime } from "@/lib/dates";
import { getFolder, getNote, listFolders } from "@/lib/notes";
import Icon from "@/components/icons";
import NoteEditor from "@/components/notes/note-editor";
import { destroyNoteAction, restoreNoteAction } from "../actions";
import { rowLabels } from "../view";

export async function generateMetadata({ params }) {
  const user = await requireUser();
  const t = await getT();
  const note = getNote(user.id, toId((await params).id));
  return { title: note?.title || t("notes.untitled") };
}

// One note. Open notes are edited in place (saved while typing);
// a note in "Recently deleted" is shown read-only with restore / delete.
export default async function NotePage({ params }) {
  const user = await requireUser();
  const t = await getT();
  const note = getNote(user.id, toId((await params).id));
  if (!note) notFound();
  const folder = note.folder_id ? getFolder(user.id, note.folder_id) : null;

  if (note.deleted_at) {
    return (
      <div className="mx-auto max-w-xl space-y-4">
        <Link href="/notes/folder/deleted" className="-ml-2 inline-flex items-center gap-0.5 rounded-full py-1.5 pl-1 pr-3 font-medium text-primary hover:bg-soft">
          <Icon name="chevronLeft" className="h-6 w-6" strokeWidth={2.2} /> {t("notes.recentlyDeleted")}
        </Link>
        <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-accent-soft px-4 py-3 text-sm">
          <span className="min-w-0 flex-1">{t("notes.deletedNote")}</span>
          <form action={restoreNoteAction}>
            <input type="hidden" name="id" value={note.id} />
            <button type="submit" className="rounded-full bg-primary px-4 py-2 font-semibold text-on-primary">{t("notes.restore")}</button>
          </form>
          <form action={destroyNoteAction}>
            <input type="hidden" name="id" value={note.id} />
            <button type="submit" className="rounded-full bg-danger-soft px-4 py-2 font-semibold text-danger">{t("notes.deleteForever")}</button>
          </form>
        </div>
        {/* body_html was cleaned by cleanNoteHtml() when saved */}
        <div className="note-body opacity-80" dangerouslySetInnerHTML={{ __html: note.body_html }} />
      </div>
    );
  }

  const L = (k) => t(`notes.editor.${k}`);
  return (
    <NoteEditor
      note={{ id: note.id, html: note.body_html, pinned: !!note.pinned, folder_id: note.folder_id, edited: localDateTime(note.updated_at) }}
      back={{ href: folder ? `/notes/folder/${folder.id}` : "/notes/folder/all", label: folder ? folder.name : t("notes.allNotes") }}
      folders={listFolders(user.id).map((f) => ({ id: f.id, name: f.name }))}
      labels={{
        ...rowLabels(t),
        done: L("done"),
        saving: L("saving"),
        saved: L("saved"),
        edited: L("edited"),
        format: L("format"),
        title: L("title"),
        heading: L("heading"),
        subheading: L("subheading"),
        body: L("body"),
        bold: L("bold"),
        italic: L("italic"),
        underline: L("underline"),
        strike: L("strike"),
        bullets: L("bullets"),
        numbers: L("numbers"),
        checklist: L("checklist"),
        addPhoto: L("photo"),
        uploading: L("uploading"),
        imageError: t("notes.errors.image"),
        toolbar: L("toolbar"),
      }}
    />
  );
}
