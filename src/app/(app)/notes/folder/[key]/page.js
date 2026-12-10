import Link from "next/link";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getLocale, getT } from "@/i18n";
import { toId, cut } from "@/lib/format";
import { DELETED_DAYS, NOTE_SORTS, getFolder, listFolders, listNotes, tidyNotes } from "@/lib/notes";
import ActionForm from "@/components/action-form";
import Icon from "@/components/icons";
import SearchBox from "@/components/search-box";
import { ComposeBar, NoteSections } from "@/components/notes/sections";
import Sheet, { SheetButton } from "@/components/notes/sheet";
import {
  deleteFolderAction, destroyNoteAction, emptyDeletedAction, renameFolderAction, restoreNoteAction, sortNotesAction,
} from "../../actions";
import { noteSections, rowLabels } from "../../view";

// One list of notes: "all", "deleted" (Recently deleted) or a folder id.
async function load(key, userId, t) {
  if (key === "all") return { which: "all", title: t("notes.allNotes") };
  if (key === "deleted") return { which: "deleted", title: t("notes.recentlyDeleted") };
  const folder = getFolder(userId, toId(key));
  return folder ? { which: folder.id, title: folder.name, folder } : null;
}

export async function generateMetadata({ params }) {
  const user = await requireUser();
  const t = await getT();
  const view = await load((await params).key, user.id, t);
  return { title: view?.title ?? t("notes.title") };
}

export default async function NotesFolderPage({ params, searchParams }) {
  const user = await requireUser();
  const t = await getT();
  const locale = await getLocale();
  const view = await load((await params).key, user.id, t);
  if (!view) notFound();
  const q = cut(String((await searchParams).q ?? "").trim(), 100);
  const saved = (await cookies()).get("notes_sort")?.value;
  const sort = NOTE_SORTS.includes(saved) ? saved : "edited";
  tidyNotes(user.id);

  const folders = listFolders(user.id);
  const deleted = view.which === "deleted";
  const rows = listNotes(user.id, { which: view.which, q, sort });
  const sections = noteSections(rows, { t, locale, sort, folders, showFolder: view.which === "all" });
  const sheet = { closeLabel: t("settings.close") };

  return (
    <div className="mx-auto max-w-xl space-y-5 pb-20">
      <div className="flex items-center justify-between gap-2">
        <Link href="/notes" className="-ml-2 flex items-center gap-0.5 rounded-full py-1.5 pl-1 pr-3 font-medium text-primary hover:bg-soft">
          <Icon name="chevronLeft" className="h-6 w-6" strokeWidth={2.2} /> {t("notes.folders")}
        </Link>
        {!deleted && (
          <Sheet
            {...sheet}
            title={view.title}
            triggerLabel={t("notes.actions")}
            trigger={<Icon name="more" className="h-6 w-6" strokeWidth={3} />}
            triggerClassName="flex h-10 w-10 items-center justify-center rounded-full text-primary ring-1 ring-line hover:bg-soft"
          >
            <p className="px-3 text-xs font-semibold uppercase tracking-wider text-muted">{t("notes.sort")}</p>
            <form action={sortNotesAction}>
              {NOTE_SORTS.map((s) => (
                <SheetButton key={s} type="submit" name="sort" value={s} icon="sort" tone={s === sort ? "primary" : "fg"} label={`${t(`notes.sorts.${s}`)}${s === sort ? " ✓" : ""}`} />
              ))}
            </form>
            {view.folder && (
              <div className="mt-2 space-y-2 border-t border-line pt-3">
                <ActionForm action={renameFolderAction} submitLabel={t("notes.rename")} className="flex flex-wrap gap-2" buttonClassName="rounded-2xl bg-primary px-4 py-3 font-semibold text-on-primary disabled:opacity-60">
                  <input type="hidden" name="id" value={view.folder.id} />
                  <input name="name" required maxLength={50} defaultValue={view.folder.name} aria-label={t("notes.folderName")} className="min-w-0 flex-1 rounded-2xl bg-soft px-4 py-3 outline-none ring-primary focus:ring-2" />
                </ActionForm>
                <form action={deleteFolderAction}>
                  <input type="hidden" name="id" value={view.folder.id} />
                  <SheetButton type="submit" icon="trash" tone="danger" label={t("notes.deleteFolder")} />
                </form>
                <p className="px-3 text-xs text-muted">{t("notes.deleteFolderHint")}</p>
              </div>
            )}
          </Sheet>
        )}
      </div>

      <h1 className="text-3xl font-bold tracking-tight">{view.title}</h1>

      <SearchBox autoFocus={false} initial={q} placeholder={t("notes.searchPlaceholder")} clearLabel={t("notes.clear")} submitLabel={t("notes.search")} />

      {deleted ? (
        <>
          <div className="flex items-center justify-between gap-3 rounded-2xl bg-accent-soft px-4 py-3 text-sm">
            <span>{t("notes.deletedHint", { days: DELETED_DAYS })}</span>
            {rows.length > 0 && (
              <Sheet {...sheet} title={t("notes.emptyDeleted")} triggerLabel={t("notes.emptyDeleted")} trigger={t("notes.emptyDeleted")} triggerClassName="shrink-0 font-semibold text-danger">
                <p className="mb-3 px-1 text-sm text-muted">{t("notes.emptyDeletedHint")}</p>
                <form action={emptyDeletedAction}>
                  <SheetButton type="submit" icon="trash" tone="danger" label={t("notes.emptyDeleted")} />
                </form>
              </Sheet>
            )}
          </div>
          {sections.length ? (
            sections.map((s) => (
              <section key={s.key} className="space-y-2">
                <h2 className="px-1 text-sm font-semibold">{s.title}</h2>
                <ul className="divide-y divide-line overflow-hidden rounded-2xl bg-surface shadow-sm ring-1 ring-line">
                  {s.notes.map((n) => (
                    <li key={n.id} className="flex items-center gap-2 px-4 py-3">
                      <Link href={`/notes/${n.id}`} className="min-w-0 flex-1">
                        <span className="block truncate font-semibold">{n.title || t("notes.untitled")}</span>
                        <span className="block truncate text-sm text-muted">{n.left}</span>
                      </Link>
                      <form action={restoreNoteAction}>
                        <input type="hidden" name="id" value={n.id} />
                        <button type="submit" title={t("notes.restore")} aria-label={t("notes.restore")} className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-soft text-primary">
                          <Icon name="undo" className="h-5 w-5" />
                        </button>
                      </form>
                      <form action={destroyNoteAction}>
                        <input type="hidden" name="id" value={n.id} />
                        <button type="submit" title={t("notes.deleteForever")} aria-label={t("notes.deleteForever")} className="flex h-10 w-10 items-center justify-center rounded-full bg-danger-soft text-danger">
                          <Icon name="trash" className="h-5 w-5" />
                        </button>
                      </form>
                    </li>
                  ))}
                </ul>
              </section>
            ))
          ) : (
            <p className="py-16 text-center text-muted">{q ? t("notes.noResults") : t("notes.deletedEmpty")}</p>
          )}
        </>
      ) : (
        <>
          <NoteSections sections={sections} folders={folders} labels={rowLabels(t)} empty={q ? t("notes.noResults") : t("notes.empty")} />
          <ComposeBar label={t("notes.compose")} count={t("notes.count", { count: rows.length })} folderId={view.folder?.id ?? ""} />
        </>
      )}
    </div>
  );
}
