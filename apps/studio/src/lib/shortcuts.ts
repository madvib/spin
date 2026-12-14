/**
 * The studio's keyboard verbs: `Mod+Z` undo, `Mod+Shift+Z`/`Mod+Y` redo,
 * `Mod+S` save, where `Mod` is Command on a Mac and Control elsewhere.
 *
 * Scope rules:
 *
 * - a field owns its own undo: `Mod+Z` in an input, textarea, select or
 *   contenteditable rewinds that field, not the document;
 * - while a `<dialog>` is open, the page behind it does not answer;
 * - save reaches everywhere: `Mod+S` is prevented even in a field, where
 *   it has no other meaning.
 *
 * Whether the document can move is for `undo`/`redo`/`saveThemeToDisk`
 * to answer; this file only routes the keys.
 */

import {
  activeName,
  canRedo,
  canUndo,
  isDirty,
  projectWritable,
  redo,
  saveThemeToDisk,
  undo,
} from "./store.ts";

/** Whether the event's target keeps an undo history of its own. */
function ownsUndo(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
}

/**
 * Install the bindings on the window; the returned function removes them.
 */
export function installShortcuts(): () => void {
  const onKey = (event: KeyboardEvent): void => {
    if (event.repeat || !(event.metaKey || event.ctrlKey) || event.altKey) return;
    if (document.querySelector("dialog[open]") !== null) return;
    // A consumer app has no document verbs: its themes belong upstream.
    if (!projectWritable()) return;

    const key = event.key.toLowerCase();
    if (key === "s") {
      event.preventDefault();
      const name = activeName();
      if (isDirty(name)) void saveThemeToDisk(name);
      return;
    }

    if (ownsUndo(event.target)) return;

    if (key === "z" && !event.shiftKey) {
      event.preventDefault();
      if (canUndo()) undo();
      return;
    }
    if ((key === "z" && event.shiftKey) || key === "y") {
      event.preventDefault();
      if (canRedo()) redo();
    }
  };

  globalThis.addEventListener("keydown", onKey);
  return () => globalThis.removeEventListener("keydown", onKey);
}
