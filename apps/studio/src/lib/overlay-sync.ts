/**
 * Overlay draft sync and launcher corner preference.
 *
 * Keeps external agent `brand_draft` overlay updates synchronized into
 * Studio's live document state without bloating `store.ts`.
 */

import { createSignal } from "solid-js";
import { spinClient, spinClientAt } from "./client.ts";

export type FabCorner = "top-left" | "top-right" | "bottom-left" | "bottom-right";

const FAB_CORNER_KEY = "spin-fab-corner";

function readStoredCorner(): FabCorner {
  try {
    const value = localStorage.getItem(FAB_CORNER_KEY);
    if (
      value === "top-left" ||
      value === "top-right" ||
      value === "bottom-left" ||
      value === "bottom-right"
    ) {
      return value;
    }
  } catch {
    // Private mode keeps default.
  }
  return "bottom-right";
}

const [fabCorner, setFabCornerSignal] = createSignal<FabCorner>(readStoredCorner());

export { fabCorner };

export function setFabCorner(corner: FabCorner): void {
  setFabCornerSignal(corner);
  try {
    localStorage.setItem(FAB_CORNER_KEY, corner);
  } catch {
    // Private mode keeps session preference.
  }
  if (typeof window !== "undefined" && window.parent !== window) {
    window.parent.postMessage(`spin:fab-${corner}`, "*");
  }
}

const lastPushedOverlay: Record<string, string> = {};
let localOverlayWrites = 0;
let localOverlayRevision = 0;

export function beginLocalOverlayWrite(): void {
  localOverlayWrites++;
  localOverlayRevision++;
}

export function finishLocalOverlayWrite(): void {
  localOverlayWrites--;
  localOverlayRevision++;
}

export function notePushedOverlay(name: string, doc: unknown): void {
  lastPushedOverlay[name] = JSON.stringify(doc);
}

/** One changed token path in an agent draft: dotted path with before/after JSON. */
export interface DraftChange {
  readonly path: string;
  readonly before: string;
  readonly after: string;
}

/** An agent draft awaiting review: the text it would replace, and what changed. */
export interface PendingAgentDraft {
  readonly beforeText: string;
  readonly draftText: string;
  readonly changes: readonly DraftChange[];
}

const [pendingAgentDrafts, setPendingAgentDrafts] = createSignal<
  Record<string, PendingAgentDraft>
>({});

export { pendingAgentDrafts };

/** The flattened leaf paths of a JSON document, dotted. */
function leafPaths(value: unknown, prefix: string, out: Map<string, string>): void {
  if (typeof value === "object" && value !== null) {
    if (Array.isArray(value)) {
      value.forEach((item, i) => leafPaths(item, `${prefix}[${i}]`, out));
      return;
    }
    for (const [key, item] of Object.entries(value)) {
      leafPaths(item, prefix === "" ? key : `${prefix}.${key}`, out);
    }
    return;
  }
  out.set(prefix, JSON.stringify(value) ?? "null");
}

/** The leaf paths two documents disagree on, before → proposed. Unparseable pairs yield none. */
export function diffTokenPaths(beforeText: string, draftText: string): DraftChange[] {
  let before: unknown;
  let draft: unknown;
  try {
    before = JSON.parse(beforeText);
    draft = JSON.parse(draftText);
  } catch {
    return [];
  }
  const beforeLeaves = new Map<string, string>();
  const draftLeaves = new Map<string, string>();
  leafPaths(before, "", beforeLeaves);
  leafPaths(draft, "", draftLeaves);
  const out: DraftChange[] = [];
  for (const [path, after] of draftLeaves) {
    const beforeValue = beforeLeaves.get(path);
    if (beforeValue !== after) {
      out.push({ path, before: beforeValue ?? "—", after });
    }
  }
  for (const [path, beforeValue] of beforeLeaves) {
    if (!draftLeaves.has(path)) {
      out.push({ path, before: beforeValue, after: "—" });
    }
  }
  return out.sort((a, b) => a.path < b.path ? -1 : 1);
}

export function noteAgentDraft(name: string, beforeText: string, draftText: string): void {
  if (beforeText === draftText) return;
  setPendingAgentDrafts((prev) => {
    const current = prev[name];
    if (current !== undefined && current.draftText === draftText) return prev;
    return {
      ...prev,
      [name]: { beforeText, draftText, changes: diffTokenPaths(beforeText, draftText) },
    };
  });
}

export function clearAgentDraft(name: string): void {
  setPendingAgentDrafts((prev) => {
    if (prev[name] === undefined) return prev;
    const next = { ...prev };
    delete next[name];
    return next;
  });
}

export async function pullExternalOverlayDrafts(
  getCurrentText: (name: string) => string | undefined,
  applyDraft: (name: string, formatted: string) => void,
): Promise<void> {
  if (localOverlayWrites > 0) return;
  const revision = localOverlayRevision;
  try {
    const base = new URLSearchParams(location.search).get("app");
    const client = base !== null
      ? await spinClientAt(new URL("/__spin/rpc", base).toString())
      : await spinClient();
    const state = await client.overlay.get({});
    if (localOverlayWrites > 0 || localOverlayRevision !== revision || !state.open) return;
    for (const [name, doc] of Object.entries(state.themes)) {
      const compact = JSON.stringify(doc);
      if (lastPushedOverlay[name] === compact) continue;
      const formatted = JSON.stringify(doc, null, 2);
      if (getCurrentText(name) === formatted) {
        lastPushedOverlay[name] = compact;
        continue;
      }
      applyDraft(name, formatted);
      lastPushedOverlay[name] = compact;
    }
  } catch {
    // Unreachable daemon; next heartbeat retries.
  }
}
