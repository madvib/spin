import { createMemo, createSignal } from "solid-js";
import { editTokens } from "./editing.ts";
import type { TokenEdit } from "./editing.ts";
import { clearPreviewPaint, paintPreview } from "./preview.ts";
import { lockstepEdits, measure } from "./scale.ts";
import type { ScaleEdit } from "./scale.ts";
import type { TokenRow } from "./tokens.ts";

/**
 * A group moving together: one gesture paints every linked sibling's
 * proposal on the preview surface, then lands them as one edit on release
 * (or takes the paint off, on abandon). Rows are never overlaid with
 * in-flight proposals — a re-render mid-gesture replaces the element under
 * the pointer and kills the drag. The link is session state, per group.
 */

/** Each group's link, as an author left it this session. */
const [links, setLinks] = createSignal<Readonly<Record<string, boolean>>>({});

/** Whether this group's values currently move together. */
export function linkedFor(group: string): boolean {
  return links()[group] ?? true;
}

/** Set a group's link. */
export function setLinked(group: string, linked: boolean): void {
  setLinks((prev) => ({ ...prev, [group]: linked }));
}

let paint: (() => void) | undefined;

/** The gesture abandoned: nothing painted. */
function abandon(): void {
  paint?.();
  paint = undefined;
  clearPreviewPaint();
}

function paintEdits(
  steps: readonly TokenRow[],
  edits: readonly ScaleEdit[],
): void {
  const vars: Record<string, string> = {};
  for (const edit of edits) {
    const row = steps.find((step) => step.path === edit.path.join("."));
    if (row !== undefined) vars[row.variable] = edit.value;
  }
  paint?.();
  paint = paintPreview(vars);
}

/** The multiplier a linked drag has reached, e.g. `1.25×`; undefined when unmeasurable. */
function ratioOf(
  steps: readonly TokenRow[],
  path: string,
  next: string,
): string | undefined {
  const origin = steps.find((step) => step.path === path);
  const before = origin === undefined ? undefined : measure(origin.value);
  const after = measure(next);
  if (
    before === undefined || after === undefined ||
    before.kind !== after.kind || before.n === 0
  ) return undefined;
  return `${Number((after.n / before.n).toFixed(2))}×`;
}

function commit(
  steps: readonly TokenRow[],
  path: string,
  next: string,
  linked: boolean,
): boolean {
  const edits: readonly TokenEdit[] = lockstepEdits(steps, path, next, linked);
  abandon();
  return editTokens(edits);
}

/** One group: its rows as the document holds them, and a gesture's handlers. */
export interface Lockstep {
  /** The token group this lockstep belongs to, named for its controls. */
  readonly name: string;
  /**
   * The group's rows as the document holds them — never overlaid with
   * in-flight proposals; the paint is the live layer.
   */
  readonly rows: () => readonly TokenRow[];
  /**
   * One row dragged: linked values proposed and painted, nothing written.
   * The family's one painter per variable, dragged row included.
   */
  readonly preview: (path: string, next: string) => void;
  /** The gesture's end: the group as ONE edit, or the document's refusal. */
  readonly commit: (path: string, next: string) => boolean;
  /** The gesture abandoned: nothing painted. */
  readonly abandon: () => void;
  /** Whether this group's values currently move together. */
  readonly linked: () => boolean;
  /**
   * A row's shown value: its in-flight proposal mid-drag, else the committed
   * value. Read per-row so a drag updates only that text node, without
   * re-keying `<For each={rows()}>`.
   */
  readonly shown: (path: string, committed: string) => string;
  /** The multiplier in flight when a linked scale is being dragged, e.g. `1.25×`. */
  readonly activeRatio: () => string | undefined;
}

/**
 * Bind the handlers to one group of rows. Rows are re-read per gesture,
 * never captured at build, so a commit measures against the document.
 */
export function createLockstep(
  group: () => readonly TokenRow[],
  name: string,
): Lockstep {
  const raw = createMemo(group);
  const [proposals, setProposals] = createSignal<
    Readonly<Record<string, string>>
  >({});
  const [ratio, setRatio] = createSignal<string | undefined>(undefined);
  const resetTransient = (): void => {
    setProposals({});
    setRatio(undefined);
  };
  return {
    name,
    rows: raw,
    preview: (path, next) => {
      const steps = raw();
      const isLinked = linkedFor(name);
      const edits = lockstepEdits(steps, path, next, isLinked);
      const map: Record<string, string> = {};
      for (const edit of edits) {
        // Siblings only: the dragged row reads its own draft, and a
        // proposal echoing back would rewrite its thumb mid-gesture.
        const key = edit.path.join(".");
        if (key !== path) map[key] = edit.value;
      }
      setProposals(map);
      setRatio(isLinked ? ratioOf(steps, path, next) : undefined);
      paintEdits(steps, edits);
    },
    commit: (path, next) => {
      resetTransient();
      return commit(raw(), path, next, linkedFor(name));
    },
    abandon: () => {
      resetTransient();
      abandon();
    },
    linked: () => linkedFor(name),
    shown: (path, committed) => proposals()[path] ?? committed,
    activeRatio: ratio,
  };
}
