"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { toId } from "@/lib/format";
import {
  MAX_FOLDER_NAME, MAX_NOTE_HTML, NOTE_SORTS, addNoteImage, createFolder, createNote, deleteFolder, destroyNote, emptyDeleted,
  getFolder, getNote, moveNote, renameFolder, restoreNote, saveNote, setPinned, trashNote,
} from "@/lib/notes";

// Every action works on the signed-in user's own notes only (all roles).

const refresh = () => revalidatePath("/notes", "layout");

// Compose: a new empty note (in the folder being viewed) opens in the editor.
export async function newNoteAction(formData) {
  const user = await requireUser();
  const folder = toId(formData.get("folder_id"));
  const id = createNote(user.id, folder && getFolder(user.id, folder) ? folder : null);
  redirect(`/notes/${id}`);
}

// Autosave from the editor. Returns { savedAt } or { error }.
export async function saveNoteAction(id, html) {
  const user = await requireUser();
  const t = await getT();
  if (typeof html !== "string" || html.length > MAX_NOTE_HTML) return { error: t("notes.errors.tooLong") };
  if (!getNote(user.id, toId(id))) return { error: t("notes.errors.notFound") };
  saveNote(user.id, toId(id), html);
  return { savedAt: Date.now() };
}

// A picture picked in the editor (already made smaller on the phone). Returns { url } or { error }.
export async function noteImageAction(formData) {
  const user = await requireUser();
  const t = await getT();
  const result = await addNoteImage(user.id, toId(formData.get("note_id")), formData.get("image"));
  if (result.errorKey) return { error: t(result.errorKey) };
  return { url: `/note-image/${result.id}` };
}

export async function pinNoteAction(formData) {
  const user = await requireUser();
  setPinned(user.id, toId(formData.get("id")), formData.get("pinned") === "1");
  refresh();
}

export async function moveNoteAction(formData) {
  const user = await requireUser();
  moveNote(user.id, toId(formData.get("id")), toId(formData.get("folder_id")));
  refresh();
}

export async function trashNoteAction(formData) {
  const user = await requireUser();
  trashNote(user.id, toId(formData.get("id")));
  refresh();
  if (formData.get("back")) redirect(String(formData.get("back")).startsWith("/notes") ? String(formData.get("back")) : "/notes");
}

export async function restoreNoteAction(formData) {
  const user = await requireUser();
  restoreNote(user.id, toId(formData.get("id")));
  refresh();
}

export async function destroyNoteAction(formData) {
  const user = await requireUser();
  destroyNote(user.id, toId(formData.get("id")));
  refresh();
}

export async function emptyDeletedAction() {
  const user = await requireUser();
  emptyDeleted(user.id);
  refresh();
}

const folderName = (formData) => String(formData.get("name") ?? "").trim().replace(/\s+/g, " ");

export async function createFolderAction(formData) {
  const user = await requireUser();
  const t = await getT();
  const name = folderName(formData);
  if (!name || name.length > MAX_FOLDER_NAME) return { error: t("notes.errors.folderName") };
  createFolder(user.id, name);
  refresh();
  return { message: t("notes.folderCreated") };
}

export async function renameFolderAction(formData) {
  const user = await requireUser();
  const t = await getT();
  const name = folderName(formData);
  if (!name || name.length > MAX_FOLDER_NAME) return { error: t("notes.errors.folderName") };
  renameFolder(user.id, toId(formData.get("id")), name);
  refresh();
  return { message: t("common.saved") };
}

export async function deleteFolderAction(formData) {
  const user = await requireUser();
  deleteFolder(user.id, toId(formData.get("id")));
  refresh();
  redirect("/notes");
}

// "Sort by" in a folder's menu; remembered on this device like the theme.
export async function sortNotesAction(formData) {
  await requireUser();
  const sort = String(formData.get("sort"));
  if (!NOTE_SORTS.includes(sort)) return;
  (await cookies()).set("notes_sort", sort, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  refresh();
}
