import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getLocale, getT } from "@/i18n";
import { folderCounts, listFolders, listNotes, tidyNotes } from "@/lib/notes";
import ActionForm from "@/components/action-form";
import Icon from "@/components/icons";
import SearchBox from "@/components/search-box";
import { ComposeBar, NoteSections } from "@/components/notes/sections";
import Sheet from "@/components/notes/sheet";
import { createFolderAction } from "./actions";
import { noteSections, rowLabels } from "./view";
import { cut } from "@/lib/format";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("notes.title") };
}

// Notes home: search, "All notes", the user's folders, "Recently deleted",
// a new-folder button and the compose button. Searching lists matching notes.
export default async function NotesPage({ searchParams }) {
  const user = await requireUser();
  const t = await getT();
  const locale = await getLocale();
  const q = cut(String((await searchParams).q ?? "").trim(), 100);
  tidyNotes(user.id);
  const folders = listFolders(user.id);
  const counts = folderCounts(user.id);
  const results = q ? noteSections(listNotes(user.id, { q }), { t, locale, sort: "edited", folders, showFolder: true }) : null;

  return (
    <div className="mx-auto max-w-xl space-y-5 pb-20">
      <div className="flex items-end justify-between gap-3">
        <h1 className="text-3xl font-bold tracking-tight">{t("notes.title")}</h1>
        <Sheet
          title={t("notes.newFolder")}
          closeLabel={t("settings.close")}
          triggerLabel={t("notes.newFolder")}
          trigger={<Icon name="folderPlus" className="h-6 w-6" />}
          triggerClassName="flex h-10 w-10 items-center justify-center rounded-full text-primary hover:bg-soft"
        >
          <ActionForm action={createFolderAction} submitLabel={t("notes.create")} resetOnSuccess className="space-y-3" buttonClassName="w-full rounded-2xl bg-primary px-4 py-3 font-semibold text-on-primary disabled:opacity-60">
            <input name="name" required maxLength={50} placeholder={t("notes.folderName")} aria-label={t("notes.folderName")} className="w-full rounded-2xl bg-soft px-4 py-3 outline-none ring-primary focus:ring-2" />
          </ActionForm>
        </Sheet>
      </div>

      <SearchBox autoFocus={false} initial={q} placeholder={t("notes.searchPlaceholder")} clearLabel={t("notes.clear")} submitLabel={t("notes.search")} />

      {results ? (
        <NoteSections sections={results} folders={folders} labels={rowLabels(t)} empty={t("notes.noResults")} />
      ) : (
        <>
          <section className="space-y-2">
            <h2 className="px-1 text-xs font-semibold uppercase tracking-wider text-muted">{t("notes.folders")}</h2>
            <div className="divide-y divide-line overflow-hidden rounded-2xl bg-surface shadow-sm ring-1 ring-line">
              <FolderLink href="/notes/folder/all" icon="folder" tone="text-accent" name={t("notes.allNotes")} count={counts?.all_count ?? 0} />
              {folders.map((f) => (
                <FolderLink key={f.id} href={`/notes/folder/${f.id}`} icon="folder" tone="text-primary" name={f.name} count={f.count} />
              ))}
              <FolderLink href="/notes/folder/deleted" icon="trash" tone="text-muted" name={t("notes.recentlyDeleted")} count={counts?.deleted_count ?? 0} />
            </div>
          </section>
          <p className="px-1 text-sm text-muted">{t("notes.privateHint")}</p>
        </>
      )}

      <ComposeBar label={t("notes.compose")} count={results ? null : t("notes.count", { count: counts?.all_count ?? 0 })} />
    </div>
  );
}

function FolderLink({ href, icon, tone, name, count }) {
  return (
    <Link href={href} className="flex items-center gap-3 px-4 py-3.5 transition hover:bg-soft active:bg-soft">
      <Icon name={icon} className={`h-6 w-6 shrink-0 ${tone}`} />
      <span className="min-w-0 flex-1 truncate font-medium">{name}</span>
      <span className="text-muted">{count}</span>
      <Icon name="chevronRight" className="h-5 w-5 shrink-0 text-muted" />
    </Link>
  );
}
