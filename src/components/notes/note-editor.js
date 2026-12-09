"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import Icon from "../icons";
import Sheet, { SheetButton } from "./sheet";
import { moveNoteAction, noteImageAction, pinNoteAction, saveNoteAction, trashNoteAction } from "@/app/(app)/notes/actions";

const SAVE_DELAY = 800; // ms after the last key press
const MAX_SIDE = 1600; // photos are made smaller on the phone before upload
const EMPTY = "<h1><br></h1>";

// Note editor: one contentEditable area (no library). The first line is the
// title. A toolbar for text styles, lists, a checklist and photos sits at the
// bottom, just above the phone keyboard when it is open. Saves by itself.
export default function NoteEditor({ note, back, folders, labels }) {
  const editor = useRef(null);
  const range = useRef(null); // last cursor position inside the note
  const lastSaved = useRef(note.html || EMPTY);
  const timer = useRef(null);
  const fileInput = useRef(null);
  const menu = useRef(null);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [focused, setFocused] = useState(false);
  const [styles, setStyles] = useState(false);
  const [keyboard, setKeyboard] = useState(0);
  const [active, setActive] = useState({});
  const [, startTransition] = useTransition();

  const save = useCallback(async () => {
    clearTimeout(timer.current);
    const el = editor.current;
    if (!el) return;
    const html = el.innerHTML;
    if (html === lastSaved.current) return;
    lastSaved.current = html;
    setStatus("saving");
    const result = await saveNoteAction(note.id, html);
    if (result?.error) {
      setError(result.error);
      setStatus("");
      lastSaved.current = "";
    } else {
      setError("");
      setStatus("saved");
    }
  }, [note.id]);

  const changed = useCallback(() => {
    setStatus("");
    clearTimeout(timer.current);
    timer.current = setTimeout(save, SAVE_DELAY);
  }, [save]);

  // First render: put the saved text in; a new note starts with an empty title line.
  useEffect(() => {
    const el = editor.current;
    el.innerHTML = note.html || EMPTY;
    document.execCommand("defaultParagraphSeparator", false, "p");
    if (!note.html) {
      el.focus();
      placeCaret(el.firstChild ?? el);
    }
    const flush = () => document.visibilityState === "hidden" && save();
    document.addEventListener("visibilitychange", flush);
    window.addEventListener("pagehide", save);
    return () => {
      document.removeEventListener("visibilitychange", flush);
      window.removeEventListener("pagehide", save);
      save();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Remember the cursor and which styles are on, for the toolbar.
  useEffect(() => {
    function onSelection() {
      const sel = document.getSelection();
      if (!sel?.rangeCount || !editor.current?.contains(sel.anchorNode)) return;
      range.current = sel.getRangeAt(0).cloneRange();
      const block = closest(sel.anchorNode, "h1,h2,h3,p,div,li");
      setActive({
        bold: document.queryCommandState("bold"),
        italic: document.queryCommandState("italic"),
        underline: document.queryCommandState("underline"),
        strike: document.queryCommandState("strikeThrough"),
        block: block?.tagName.toLowerCase(),
        list: closest(sel.anchorNode, "ul.checklist") ? "check" : closest(sel.anchorNode, "ol") ? "ol" : closest(sel.anchorNode, "ul") ? "ul" : "",
      });
    }
    document.addEventListener("selectionchange", onSelection);
    return () => document.removeEventListener("selectionchange", onSelection);
  }, []);

  // Phones: keep the toolbar on top of the on-screen keyboard.
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const update = () => setKeyboard(Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop)));
    vv.addEventListener("resize", update);
    vv.addEventListener("scroll", update);
    return () => {
      vv.removeEventListener("resize", update);
      vv.removeEventListener("scroll", update);
    };
  }, []);

  // Put the cursor back in the note (a tap outside, e.g. on a photo button, may have moved it).
  function restore() {
    const el = editor.current;
    const sel = document.getSelection();
    if (document.activeElement === el && sel?.rangeCount && el.contains(sel.anchorNode)) return;
    el.focus({ preventScroll: true });
    if (range.current) {
      sel.removeAllRanges();
      sel.addRange(range.current);
    }
  }

  function run(command, value) {
    restore();
    document.execCommand(command, false, value);
    changed();
  }

  function setBlock(tag) {
    run("formatBlock", `<${tag}>`);
    setStyles(false);
  }

  function toggleList(kind) {
    restore();
    const node = document.getSelection()?.anchorNode;
    const list = closest(node, "ul,ol");
    const isCheck = list?.classList.contains("checklist");
    if (kind === "check") {
      if (list && list.tagName === "UL" && !isCheck) list.classList.add("checklist");
      else {
        document.execCommand("insertUnorderedList");
        unwrapLists(editor.current);
        const made = closest(document.getSelection()?.anchorNode, "ul");
        if (made && !isCheck) made.classList.add("checklist");
      }
    } else if (kind === "ul" && isCheck) {
      list.classList.remove("checklist");
      list.querySelectorAll("li[data-done]").forEach((li) => li.removeAttribute("data-done"));
    } else {
      document.execCommand(kind === "ol" ? "insertOrderedList" : "insertUnorderedList");
    }
    unwrapLists(editor.current);
    changed();
  }

  // A tap on a checklist circle ticks the item.
  function onClick(e) {
    const li = e.target.closest?.("ul.checklist > li");
    if (!li || e.target !== li) return;
    const left = li.getBoundingClientRect().left;
    if (e.clientX - left > 30) return;
    e.preventDefault();
    if (li.hasAttribute("data-done")) li.removeAttribute("data-done");
    else li.setAttribute("data-done", "1");
    changed();
  }

  function onKeyDown(e) {
    if (e.key === "Enter" && closest(document.getSelection()?.anchorNode, "ul.checklist")) {
      // a new checklist line starts unticked
      setTimeout(() => {
        const li = closest(document.getSelection()?.anchorNode, "li");
        if (li && !li.textContent.trim()) li.removeAttribute("data-done");
      });
    }
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
      e.preventDefault();
      save();
    }
  }

  // Pasted text comes in as plain text (no outside styles or pictures).
  function onPaste(e) {
    e.preventDefault();
    const text = e.clipboardData.getData("text/plain");
    document.execCommand("insertText", false, text);
  }

  async function onPhoto(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError("");
    setStatus("uploading");
    try {
      const blob = await shrink(file);
      const form = new FormData();
      form.set("note_id", String(note.id));
      form.set("image", blob, "photo.jpg");
      const result = await noteImageAction(form);
      if (result?.error) throw new Error(result.error);
      insertPhoto(result.url);
      await save();
    } catch (err) {
      setError(err.message && !err.message.includes("fetch") ? err.message : labels.imageError);
      setStatus("");
    }
  }

  // The photo goes on its own line after the line with the cursor, then an empty line to keep typing.
  function insertPhoto(url) {
    const el = editor.current;
    let block = range.current?.startContainer;
    while (block && block.parentNode !== el) block = block.parentNode;
    const img = document.createElement("img");
    img.src = url;
    img.alt = "";
    const line = document.createElement("p");
    line.appendChild(document.createElement("br"));
    if (block) block.after(img, line);
    else el.append(img, line);
    el.focus({ preventScroll: true });
    placeCaret(line);
    line.scrollIntoView({ block: "center", behavior: "smooth" });
  }

  function onDelete(e) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    startTransition(async () => {
      await save();
      await trashNoteAction(form);
    });
  }

  const statusText = status === "saving" ? labels.saving : status === "saved" ? labels.saved : status === "uploading" ? labels.uploading : "";
  const keep = (e) => e.preventDefault(); // toolbar taps keep the cursor in the note
  const tool = (on) => `flex h-10 min-w-10 items-center justify-center rounded-xl px-2 transition ${on ? "bg-primary-soft text-primary" : "text-fg hover:bg-soft"}`;

  return (
    <div className="mx-auto max-w-2xl pb-28">
      <div className="mb-3 flex items-center justify-between gap-2">
        <Link href={back.href} className="-ml-2 flex min-w-0 items-center gap-0.5 rounded-full py-1.5 pl-1 pr-3 font-medium text-primary hover:bg-soft">
          <Icon name="chevronLeft" className="h-6 w-6 shrink-0" strokeWidth={2.2} />
          <span className="truncate">{back.label}</span>
        </Link>
        <div className="flex shrink-0 items-center gap-1">
          <span aria-live="polite" className="mr-1 text-xs text-muted">{statusText}</span>
          <button type="button" onClick={() => menu.current?.showModal()} aria-label={labels.actions} className="flex h-10 w-10 items-center justify-center rounded-full text-primary ring-1 ring-line hover:bg-soft">
            <Icon name="more" className="h-6 w-6" strokeWidth={3} />
          </button>
          {focused && (
            <button type="button" onMouseDown={keep} onClick={() => { editor.current.blur(); save(); }} className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-on-primary">
              {labels.done}
            </button>
          )}
        </div>
      </div>

      <p className="mb-2 text-center text-xs text-muted">{labels.edited} {note.edited}</p>
      {error && <p role="alert" className="mb-3 rounded-xl bg-danger-soft px-3 py-2 text-sm text-danger">{error}</p>}

      <div
        ref={editor}
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        aria-multiline="true"
        aria-label={labels.untitled}
        spellCheck
        onInput={changed}
        onClick={onClick}
        onKeyDown={onKeyDown}
        onPaste={onPaste}
        onFocus={() => setFocused(true)}
        onBlur={() => { setFocused(false); save(); }}
        className="note-body min-h-[60dvh] rounded-2xl px-1 py-2 outline-none"
      />

      {/* Toolbar */}
      <div
        className={`fixed inset-x-0 z-40 px-3 ${keyboard > 80 ? "" : "bottom-[calc(5.5rem+env(safe-area-inset-bottom))] md:bottom-4"}`}
        style={keyboard > 80 ? { bottom: keyboard + 6 } : undefined}
      >
        <div className="mx-auto max-w-2xl">
          {styles && (
            <div className="mb-2 rounded-2xl bg-surface p-2 shadow-xl ring-1 ring-line">
              <div className="grid grid-cols-4 gap-1">
                {[["h1", labels.title, "text-lg font-bold"], ["h2", labels.heading, "font-bold"], ["h3", labels.subheading, "font-semibold"], ["p", labels.body, ""]].map(([tag, name, cls]) => (
                  <button key={tag} type="button" onMouseDown={keep} onClick={() => setBlock(tag)} className={`${tool(active.block === tag)} truncate ${cls}`}>
                    {name}
                  </button>
                ))}
              </div>
              <div className="mt-1 grid grid-cols-4 gap-1">
                <button type="button" onMouseDown={keep} onClick={() => run("bold")} aria-label={labels.bold} className={`${tool(active.bold)} font-bold`}>B</button>
                <button type="button" onMouseDown={keep} onClick={() => run("italic")} aria-label={labels.italic} className={`${tool(active.italic)} font-serif italic`}>I</button>
                <button type="button" onMouseDown={keep} onClick={() => run("underline")} aria-label={labels.underline} className={`${tool(active.underline)} underline`}>U</button>
                <button type="button" onMouseDown={keep} onClick={() => run("strikeThrough")} aria-label={labels.strike} className={`${tool(active.strike)} line-through`}>S</button>
              </div>
            </div>
          )}
          <div role="toolbar" aria-label={labels.toolbar} className="flex items-center justify-between gap-1 rounded-2xl bg-surface/95 p-1.5 shadow-lg ring-1 ring-line backdrop-blur">
            <button type="button" onMouseDown={keep} onClick={() => setStyles((s) => !s)} aria-label={labels.format} aria-expanded={styles} className={`${tool(styles)} font-semibold`}>
              Aa
            </button>
            <button type="button" onMouseDown={keep} onClick={() => toggleList("check")} aria-label={labels.checklist} title={labels.checklist} className={tool(active.list === "check")}>
              <Icon name="checklist" className="h-5 w-5" />
            </button>
            <button type="button" onMouseDown={keep} onClick={() => toggleList("ul")} aria-label={labels.bullets} title={labels.bullets} className={tool(active.list === "ul")}>
              <Icon name="listBullet" className="h-5 w-5" />
            </button>
            <button type="button" onMouseDown={keep} onClick={() => toggleList("ol")} aria-label={labels.numbers} title={labels.numbers} className={tool(active.list === "ol")}>
              <Icon name="listNumber" className="h-5 w-5" />
            </button>
            <button type="button" onMouseDown={keep} onClick={() => fileInput.current?.click()} aria-label={labels.addPhoto} title={labels.addPhoto} className={tool(false)}>
              <Icon name="camera" className="h-5 w-5" />
            </button>
            <input ref={fileInput} type="file" accept="image/*" onChange={onPhoto} className="hidden" />
          </div>
        </div>
      </div>

      <Sheet dialogRef={menu} trigger={null} title={labels.actions} closeLabel={labels.close}>
        <form action={pinNoteAction}>
          <input type="hidden" name="id" value={note.id} />
          <input type="hidden" name="pinned" value={note.pinned ? "0" : "1"} />
          <SheetButton type="submit" icon="pin" label={note.pinned ? labels.unpin : labels.pin} />
        </form>
        <p className="mt-2 px-3 text-xs font-semibold uppercase tracking-wider text-muted">{labels.moveTo}</p>
        <form action={moveNoteAction} className="max-h-60 overflow-y-auto">
          <input type="hidden" name="id" value={note.id} />
          {[{ id: "", name: labels.noFolder }, ...folders].map((f) => {
            const here = String(note.folder_id ?? "") === String(f.id);
            return <SheetButton key={f.id} type="submit" name="folder_id" value={f.id} disabled={here} icon="folder" tone={here ? "primary" : "fg"} label={here ? `${f.name} ✓` : f.name} />;
          })}
        </form>
        <form onSubmit={onDelete} className="mt-2 border-t border-line pt-2">
          <input type="hidden" name="id" value={note.id} />
          <input type="hidden" name="back" value={back.href} />
          <SheetButton type="submit" icon="trash" tone="danger" label={labels.delete} />
        </form>
      </Sheet>
    </div>
  );
}

function closest(node, selector) {
  const el = node?.nodeType === 1 ? node : node?.parentElement;
  const found = el?.closest(selector);
  return found?.closest("[contenteditable]") ? found : null;
}

// Some browsers put a new list inside the current <p>; lift it out.
function unwrapLists(root) {
  root.querySelectorAll("p > ul, p > ol").forEach((list) => {
    const p = list.parentElement;
    if (p.textContent.trim() === list.textContent.trim()) {
      const sel = document.getSelection();
      const node = sel?.anchorNode;
      const offset = sel?.anchorOffset ?? 0;
      p.replaceWith(...p.childNodes);
      if (node && root.contains(node)) sel.collapse(node, offset); // moving nodes loses the cursor
    }
  });
}

function placeCaret(node) {
  const r = document.createRange();
  r.selectNodeContents(node);
  r.collapse(true);
  const sel = document.getSelection();
  sel.removeAllRanges();
  sel.addRange(r);
}

// Any photo the phone can show (iPhone HEIC too) -> JPEG, longest side 1600 px.
async function shrink(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = reject;
      i.src = url;
    });
    const scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.naturalWidth * scale);
    canvas.height = Math.round(img.naturalHeight * scale);
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return await new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error(""))), "image/jpeg", 0.82));
  } finally {
    URL.revokeObjectURL(url);
  }
}
