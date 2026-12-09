import "server-only";
import { daysUntil, localDateTime } from "@/lib/dates";
import { DELETED_DAYS } from "@/lib/notes";

// Shared bits of the notes screens: labels for the client rows, and how a note
// list is split into date sections with a short time on each row.

const INTL_LOCALE = { uz: "uz-Latn-UZ", en: "en-GB", ru: "ru-RU" };

export function rowLabels(t) {
  return {
    pin: t("notes.pin"),
    unpin: t("notes.unpin"),
    move: t("notes.move"),
    moveTo: t("notes.moveTo"),
    delete: t("notes.delete"),
    untitled: t("notes.untitled"),
    photo: t("notes.photo"),
    noText: t("notes.noText"),
    actions: t("notes.actions"),
    close: t("settings.close"),
    noFolder: t("notes.noFolder"),
  };
}

// "14:05" today, "Yesterday", a weekday within a week, else 09.12.2026.
function shortWhen(local, days, t, locale) {
  if (days === 0) return local.slice(11, 16);
  if (days === -1) return t("notes.yesterday");
  const date = new Date(`${local.slice(0, 10)}T12:00:00Z`);
  if (days > -7) return new Intl.DateTimeFormat(INTL_LOCALE[locale], { weekday: "long", timeZone: "UTC" }).format(date);
  return `${local.slice(8, 10)}.${local.slice(5, 7)}.${local.slice(0, 4)}`;
}

function sectionOf(local, days, t, locale) {
  if (days === 0) return { key: "today", title: t("notes.groups.today") };
  if (days === -1) return { key: "yesterday", title: t("notes.groups.yesterday") };
  if (days > -7) return { key: "week", title: t("notes.groups.week") };
  if (days > -30) return { key: "month", title: t("notes.groups.month") };
  const date = new Date(`${local.slice(0, 7)}-15T12:00:00Z`);
  const title = new Intl.DateTimeFormat(INTL_LOCALE[locale], { month: "long", year: "numeric", timeZone: "UTC" }).format(date);
  const clean = title.replace(",", "");
  return { key: local.slice(0, 7), title: clean.charAt(0).toUpperCase() + clean.slice(1) };
}

// Rows -> [{ key, title, notes }]. Pinned notes come first in their own section;
// sorting by title gives one section without dates.
export function noteSections(rows, { t, locale, sort, folders = [], showFolder = false }) {
  const folderName = new Map(folders.map((f) => [f.id, f.name]));
  const sections = [];
  const add = (section, note) => {
    let last = sections.at(-1);
    if (!last || last.key !== section.key) sections.push((last = { ...section, notes: [] }));
    last.notes.push(note);
  };
  for (const row of rows) {
    const stamp = row.deleted_at ?? (sort === "created" ? row.created_at : row.updated_at);
    const local = localDateTime(stamp);
    const days = daysUntil(local.slice(0, 10));
    const note = {
      id: row.id,
      title: row.title,
      preview: row.preview,
      has_image: row.has_image,
      pinned: row.pinned,
      folder_id: row.folder_id,
      folderName: showFolder ? folderName.get(row.folder_id) : undefined,
      when: shortWhen(local, days, t, locale),
    };
    if (row.deleted_at) {
      const left = Math.max(1, DELETED_DAYS + daysUntil(localDateTime(row.deleted_at).slice(0, 10)));
      note.left = t("notes.daysLeft", { days: left });
    }
    if (row.pinned && !row.deleted_at) add({ key: "pinned", title: t("notes.pinned") }, note);
    else if (sort === "title" && !row.deleted_at) add({ key: "all", title: "" }, note);
    else add(sectionOf(local, days, t, locale), note);
  }
  return sections;
}
