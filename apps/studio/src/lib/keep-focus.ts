// A commit rebuilds rows with new elements, so focus returns to the new
// element with the same id (the token path) and its prior selection.
// A control with no id cannot be matched to a replacement; leave it alone.
const SELECTABLE_TYPES: Record<string, true> = {
  text: true,
  search: true,
  url: true,
  tel: true,
  password: true,
  email: true,
  number: true,
};

function selectable(
  element: HTMLElement,
): element is HTMLInputElement | HTMLTextAreaElement {
  if (element instanceof HTMLTextAreaElement) return true;
  return element instanceof HTMLInputElement && SELECTABLE_TYPES[element.type] === true;
}

/** Call before the document moves; the restore is synchronous-capture, microtask-restore. */
export function keepFocus(): void {
  if (typeof document === "undefined") return;
  const active = document.activeElement;
  if (!(active instanceof HTMLElement) || active.id === "") return;
  const id = active.id;
  const selection = selectable(active)
    ? ([active.selectionStart, active.selectionEnd] as const)
    : undefined;
  queueMicrotask(() => {
    const next = document.getElementById(id);
    if (next === null || next === active) return;
    next.focus({ preventScroll: true });
    if (selection !== undefined && selection[0] !== null && selection[1] !== null && selectable(next)) {
      try {
        next.setSelectionRange(selection[0], selection[1]);
      } catch {
        // Focus kept; this control does not take a selection.
      }
    }
  });
}
