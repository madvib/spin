/**
 * Editor state per theme: `docs` (shown), `saved` (last written), `onDisk`
 * (last read from disk). `docs !== saved` is dirty; `saved !== onDisk` is
 * diverged — a file that moved under the studio.
 */

import { createEffect, createResource, createSignal, untrack, type Resource } from "solid-js";
import { listPrimitives, type RpcComponent } from "./primitives.ts";
import { summarySwatches, type SwatchGroup } from "./overview.ts";
import {
  analyzeTheme,
  authoredLeafCount,
  declaredModes,
  fileMoved,
  fileState,
  resolveMode,
} from "./theme.ts";
import type { FileState } from "./theme.ts";
import { indexTree } from "@spinjs/theme";
import type { Mode, ThemeReport, TokenTree } from "@spinjs/theme";
import { compositeLadders, type CompositeLadders } from "./tokens.ts";

import { documentFailure, editRefusal } from "./live-edit.ts";
import { keepFocus } from "./keep-focus.ts";
import { clearPreviewPaint } from "./preview.ts";
import {
  brandFacts,
  currentProject,
  listProjectThemes,
  loadProjectTheme,
  problemText,
  type BrandFacts,
  type ProjectReport,
  type ProjectTopology,
  saveTheme,
  type StudioTheme,
} from "./themes.ts";
import { presenceUrl, spinClient } from "./client.ts";
import { canEditTheme, themeOwnerOnlyMessage } from "./write-policy.ts";
import { pendingDraftSaveProblem, rejectDraftText } from "./draft-review.ts";
import {
  beginLocalOverlayWrite,
  clearAgentDraft,
  finishLocalOverlayWrite,
  noteAgentDraft,
  notePushedOverlay,
  pendingAgentDrafts,
  pullExternalOverlayDrafts,
} from "./overlay-sync.ts";

/** The tree before any document parses: no tokens, no modes, no crash. */
const EMPTY_TREE: TokenTree = [];

/** A resource's last resolved value, kept on screen while a refetch runs. */
function live<T>(resource: Resource<T>): T | undefined {
  return resource.state === "refreshing" ? resource.latest : resource();
}

/** Every theme the project serves; refresh is explicit. Module scope: the studio is a static bundle. */
const [registryData, { refetch: refetchResource }] = createResource(listProjectThemes);

/** The registry, or `undefined` before it answers; a refetch keeps the resolved list on screen. */
export function registry() {
  return live(registryData);
}

/** The registry entry for `name`, when the project serves it. */
function listedTheme(name: string): StudioTheme | undefined {
  return registry()?.find((theme) => theme.name === name);
}

export function refetchThemes(): void {
  refetchResource();
}

/** Re-read the registry on window focus / visibility return: another tab may have changed it. */
if (typeof window !== "undefined") {
  globalThis.addEventListener("focus", () => refetchThemes());
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") refetchThemes();
  });
  /** How often the studio re-reads the overlay cell for agent drafts. */
  const PING_MS = 3_000;
  const pullDrafts = () => {
    void pullExternalOverlayDrafts(
      (name) => docs()[name],
      (name, formatted) => {
        noteAgentDraft(name, docText(name), formatted);
        setDoc(name, formatted);
      },
    );
  };
  pullDrafts();
  globalThis.setInterval(pullDrafts, PING_MS);
  if (typeof EventSource !== "undefined") {
    let presence: EventSource | undefined;
    const connect = () => {
      if (presence !== undefined) return;
      try {
        presence = new EventSource(presenceUrl());
      } catch {
        presence = undefined;
      }
    };
    connect();
    globalThis.addEventListener("pagehide", () => {
      presence?.close();
      presence = undefined;
    });
    globalThis.addEventListener("pageshow", connect);
  }
}

/** The project the daemon serves, or `undefined` before it answers; a refetch keeps it on screen. */
const [projectData, { refetch: refetchProjectResource }] = createResource(currentProject);

export function project(): ProjectReport | undefined {
  return live(projectData);
}

export function projectTopology(): ProjectTopology | undefined {
  return project()?.topology;
}

export function projectRole(): "design-system" | "consumer" {
  return projectTopology()?.role ?? "design-system";
}

export function projectWritable(): boolean {
  return projectTopology()?.writable ?? true;
}

/** Upstream themes stay read-only; a consumer's local fork is its own file. */
export function activeThemeWritable(): boolean {
  return canEditTheme(projectWritable(), listedTheme(activeName()));
}

/** Why the project could not be read, when it could not be read. */
export function projectFailure(): unknown {
  return projectData.error;
}
/** Asks the daemon about the project again. */
export function refetchProject(): void {
  refetchProjectResource();
}

/** Seat the active theme on a served name once the registry answers. */
let seated = false;
createEffect(() => {
  // Never judge against a list a refetch is about to replace.
  if (registryData.loading) return;
  const listed = registry();
  if (listed === undefined || listed.length === 0) return;
  const served = new Set(listed.map((theme) => theme.name));
  const local = listed.filter((theme) => theme.file !== null);
  const fallback = local[0] ?? listed[0];
  if (fallback === undefined) return;
  if (!seated) {
    seated = true;
    // A restored seat stands while the registry still serves it, local or
    // not; only an absent seat falls to the first local theme.
    if (!served.has(activeName())) {
      const firstLocal = local[0];
      if (firstLocal !== undefined) {
        setActiveName(firstLocal.name);
        return;
      }
    }
  }
  if (!served.has(activeName())) setActiveName(fallback.name);
});

/** The component registry, read once and shared: one fetch per caller would duplicate the payload. */
const [libraryData, { refetch: refetchLibraryResource }] = createResource(() =>
  listPrimitives(),
);
const [projectComponents, { refetch: refetchProjectComponentsResource }] = createResource(() =>
  listPrimitives("project"),
);

export function library(scope: "library" | "project" = "project"): readonly RpcComponent[] | undefined {
  const stock = live(libraryData);
  if (scope === "library" || stock?.[0]?.disconnected === true) return stock;
  return live(projectComponents);
}

export function refetchLibrary(): void {
  refetchLibraryResource();
  refetchProjectComponentsResource();
}

/** The editor text per theme, seeded from disk on first read. */
const [docs, setDocs] = createSignal<Record<string, string>>({});

/** The last-written text per theme. Equal to `docs` means clean. */
const [saved, setSaved] = createSignal<Record<string, string>>({});

/** Editor text for `name`, seeded from disk. Invariant: `seed` returns `docs[name]` when present. */
function docText(name: string): string {
  return seed(name) ?? "";
}

/** Replace one theme's editor text. */
function setDoc(name: string, text: string): void {
  setDocs((prev) => ({ ...prev, [name]: text }));
}

/** How many snapshots a theme keeps. A bounded stack means undo cannot eat a tab. */
const UNDO_LIMIT = 100;

/** A browser-kept preference; the session keeps it when storage refuses. */
function stored(key: string): string | undefined {
  try {
    return localStorage.getItem(key) ?? undefined;
  } catch {
    // Private mode: the session keeps it.
    return undefined;
  }
}

/** Ask the browser to keep a preference. */
function remember(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Private mode: the session keeps it.
  }
}

// Studio's own keys: the overlay iframe shares the host app's origin, so
// these must never collide with a host app's theme-storage keys.
const THEME_KEY = "spin-studio-theme";
const MODE_KEY = "spin-studio-mode";

const [activeName, setActiveNameSignal] = createSignal(stored(THEME_KEY) ?? "");

/** Seat a theme and remember it; the seat effect clamps a name no longer served. */
export function setActiveName(name: string): void {
  clearPreviewPaint();
  setActiveNameSignal(name);
  remember(THEME_KEY, name);
}

export { activeName };
const [brandData, { refetch: refetchBrandResource }] = createResource(
  () => {
    const root = project()?.root;
    const name = activeName();
    return root === undefined || name === "" ? undefined : { root, name };
  },
  async (key) => await brandFacts(key.root, key.name),
);

/** The active theme's brand layers, or `undefined` before they answer. */
export function activeBrand(): BrandFacts | undefined {
  return live(brandData);
}

/** Re-reads the active brand's layers from disk. */
export function refetchBrand(): void {
  void refetchBrandResource();
}

/** Author's mode choice, kept across themes; clamped per theme by `activeMode()`. */
export type ModeChoice = "light" | "dark" | "system";

/** The mode an author can choose: the theme's two lights, or the machine's. */
function modeChoiceFrom(value: string | undefined): ModeChoice {
  return value === "dark" || value === "system" ? value : "light";
}

const [chosenMode, setChosenMode] = createSignal<ModeChoice>(modeChoiceFrom(stored(MODE_KEY)));

/** Live OS preference, followed while the choice is `system`. */
const [osMode, setOsMode] = createSignal<Mode>(systemPrefersDark() ? "dark" : "light");

/** Whether the system asks for a dark studio. */
function systemPrefersDark(): boolean {
  return typeof matchMedia === "function" && matchMedia("(prefers-color-scheme: dark)").matches;
}

if (typeof window !== "undefined" && typeof matchMedia === "function") {
  const query = matchMedia("(prefers-color-scheme: dark)");
  query.addEventListener("change", () => setOsMode(query.matches ? "dark" : "light"));
}

/**
 * Shown mode: resolve `system` to the OS answer, then clamp to a mode the
 * theme serves. The choice itself is never spent by the clamp.
 */
export function activeMode(): Mode {
  const modes = activeModes();
  const choice = chosenMode();
  const wanted = choice === "system" ? osMode() : choice;
  return resolveMode(modes, wanted);
}

/** The choice the author made: light, dark, or the system's own answer. */
export function modeChoice(): ModeChoice {
  return chosenMode();
}

/** What the operating system asks for. */
export function systemMode(): Mode {
  return osMode();
}

/** The mode the author chose, remembered across the themes they seat. */
export function setActiveMode(mode: ModeChoice): void {
  setChosenMode(mode);
  remember(MODE_KEY, mode);
}

/** `onDisk`: the file's text as last read; anything but the studio moving it is divergence. */
const [onDisk, setOnDisk] = createSignal<Record<string, string>>({});

/** Track the registry's disk text; never touch the editor document. */
createEffect(() => {
  const listed = registry();
  if (listed === undefined) return;
  // Untracked: the effect answers to the registry, not to fresher own reads.
  const known = untrack(onDisk);
  const next: Record<string, string> = { ...known };
  let moved = false;
  for (const theme of listed) {
    if (next[theme.name] !== theme.text) {
      next[theme.name] = theme.text;
      moved = true;
    }
  }
  if (moved) setOnDisk(next);
});

/** Every text a theme keeps, set to one document at once. */
function setAllTexts(name: string, text: string): void {
  setDoc(name, text);
  setSaved((prev) => ({ ...prev, [name]: text }));
  setOnDisk((prev) => ({ ...prev, [name]: text }));
}

/** Seed the editor from the registry entry when it first becomes visible. */
export function seed(name: string): string | undefined {
  const fromDisk = listedTheme(name)?.text;
  if (fromDisk === undefined) return docs()[name];
  if (docs()[name] === undefined) setAllTexts(name, fromDisk);
  return docs()[name] ?? fromDisk;
}

/** True when the editor holds edits that have not been written to disk. */
export function isDirty(name: string): boolean {
  seed(name);
  return docs()[name] !== saved()[name];
}

/** The theme's file state from its three texts (`docs`, `saved`, `onDisk`). */
function fileStateOf(name: string): FileState {
  seed(name);
  return fileState(docs()[name], saved()[name], onDisk()[name]);
}

/** Invariant: divergence compares `saved` to `onDisk` only; unsaved editor edits neither cause nor clear it. */
export function divergedFromDisk(name: string): boolean {
  seed(name);
  return fileMoved(saved()[name], onDisk()[name]);
}

/** What the editor shows for the active theme. */
export function themeText(): string {
  return docText(activeName());
}

/** Undo/redo per theme as whole-text snapshots. */
interface History {
  /** Snapshots behind the current one, oldest first. */
  past: readonly string[];
  /** Snapshots ahead, newest first. Empty while editing. */
  future: readonly string[];
  /** The document as it stands. */
  present: string;
}

const [history, setHistory] = createSignal<Record<string, History>>({});

/** Seeded from the current document, not the incoming text — else nothing is behind the first edit. */
function historyFor(name: string): History {
  return history()[name] ?? { past: [], future: [], present: docText(name) };
}

/**
 * Refusals per theme, per token path. The gate refuses only edits that
 * would break a building theme; an already-broken document stays editable.
 */
const [refusals, setRefusals] = createSignal<
  Readonly<Record<string, Readonly<Record<string, string>>>>
>({});

/** The token whose value was refused last, in the theme being edited. */
const [lastRefused, setLastRefused] = createSignal<string | undefined>();

/** Why the current document does not build, when it arrived broken from outside. */
const [buildFailure, setBuildFailure] = createSignal<string | undefined>();

/** Invariant: the last refusal outranks the standing build failure. */
export function lastRefusal(): string | undefined {
  const path = lastRefused();
  const message = path === undefined ? undefined : refusals()[activeName()]?.[path];
  return message ?? buildFailure();
}

/** Why this token's value was refused, addressed by the token's path. */
export function refusalFor(path: string): string | undefined {
  return refusals()[activeName()]?.[path];
}

/** Record a refusal about no particular token, under the empty path. */
export function noteRefusal(message: string): void {
  refuse(message, "");
}

/** Record a refusal at `path`; it is dropped when a value lands at that path. */
function refuse(message: string, path: string): void {
  const theme = activeName();
  setRefusals((prev) => ({
    ...prev,
    [theme]: { ...prev[theme], [path]: message },
  }));
  setLastRefused(path);
}

function clearRefusal(paths: readonly string[]): void {
  if (paths.length === 0) return;
  const theme = activeName();
  setRefusals((prev) => {
    const held = prev[theme];
    if (held === undefined) return prev;
    const next = { ...held };
    for (const path of paths) delete next[path];
    return { ...prev, [theme]: next };
  });
  if (paths.includes(lastRefused() ?? "")) setLastRefused(undefined);
}

/** Undo/redo/revert drop every refusal for the theme: the gesture's state is gone. */
function forgetRefusals(): void {
  const theme = activeName();
  setRefusals((prev) => {
    if (prev[theme] === undefined) return prev;
    const next = { ...prev };
    delete next[theme];
    return next;
  });
  setLastRefused(undefined);
}

const [notice, setNotice] = createSignal<string | undefined>();

/** What the studio last did about a theme's file, when it did something. */
export function lastNotice(): string | undefined {
  return notice();
}

/** How long a notice stays on screen. */
const NOTICE_MS = 4_000;

let noticeTimer: ReturnType<typeof setTimeout> | undefined;

/** Say what the studio did about the file. */
export function note(message: string): void {
  setNotice(message);
  globalThis.clearTimeout(noticeTimer);
  noticeTimer = globalThis.setTimeout(() => setNotice(undefined), NOTICE_MS);
}

/** Record that a theme's unsaved edits were dropped. */
export function noteDiscarded(theme: string): void {
  note(`${theme} — the unsaved edits were dropped.`);
}

/**
 * Replace editor text (not disk). Local gate only: refuses edits that
 * would break a building theme, recorded against the touched token path.
 * The daemon re-judges on preview/save.
 */
export function setThemeTextFor(
  name: string,
  next: string,
  touched: readonly string[] = [],
): boolean {
  const refused = editRefusal(docText(name), next, touched);
  if (refused !== undefined) {
    refuse(refused.message, refused.path);
    return false;
  }
  clearRefusal(touched);
  setLastRefused(undefined);

  // Capture focus before the commit rebuilds the author's control.
  keepFocus();

  // Record history before the document moves (see `historyFor`).
  const at = historyFor(name);
  const before = docText(name);
  if (at.present === next) return true;
  setHistory((prev) => ({
    ...prev,
    [name]: {
      past: [...at.past, before].slice(-UNDO_LIMIT),
      future: [],
      present: next,
    },
  }));
  setDoc(name, next);
  void pushOverlay(name, next);
  return true;
}

export function setThemeText(next: string, touched: readonly string[] = []): boolean {
  return setThemeTextFor(activeName(), next, touched);
}

/** Push a committed edit to the running app's overlay. Fire-and-forget; the text is the source of truth. */
const overlayWrites = new Map<string, Promise<void>>();

async function pushOverlay(name: string, text: string): Promise<void> {
  // Invariant: a document that does not build never enters the overlay —
  // in dev it would take the studio's own stylesheet down with the app's.
  if (documentFailure(text) !== undefined) return;
  let document: unknown;
  try {
    document = JSON.parse(text);
  } catch {
    return;
  }
  const write = async (): Promise<void> => {
    try {
      // spinClient() already routes to the `?app=` host when one is named.
      const client = await spinClient();
      notePushedOverlay(name, document);
      await client.overlay.set({ themes: { [name]: document } });
    } catch {
      // Preview channel only; the text is the source of truth.
    }
  };
  beginLocalOverlayWrite();
  const previous = overlayWrites.get(name) ?? Promise.resolve();
  const next = previous.then(write);
  overlayWrites.set(name, next);
  try {
    await next;
  } finally {
    finishLocalOverlayWrite();
    if (overlayWrites.get(name) === next) overlayWrites.delete(name);
  }
}

/** Whether an undo is available. */
export function canUndo(): boolean {
  return historyFor(activeName()).past.length > 0;
}

/** Whether a redo is available. */
export function canRedo(): boolean {
  return historyFor(activeName()).future.length > 0;
}

/** Move within `name`'s history: paint clears first, refusals drop, the overlay follows the text. */
function stepHistory(
  name: string,
  build: (at: History) => { history: History; text: string } | undefined,
): void {
  clearPreviewPaint();
  const stepped = build(historyFor(name));
  if (stepped === undefined) return;
  setHistory((prev) => ({ ...prev, [name]: stepped.history }));
  setDoc(name, stepped.text);
  forgetRefusals();
  void pushOverlay(name, stepped.text);
}

export function undo(): void {
  stepHistory(activeName(), (at) => {
    const previous = at.past[at.past.length - 1];
    return previous === undefined
      ? undefined
      : {
          history: {
            past: at.past.slice(0, -1),
            future: [at.present, ...at.future],
            present: previous,
          },
          text: previous,
        };
  });
}

export function redo(): void {
  stepHistory(activeName(), (at) => {
    const next = at.future[0];
    return next === undefined
      ? undefined
      : {
          history: {
            past: [...at.past, at.present],
            future: at.future.slice(1),
            present: next,
          },
          text: next,
        };
  });
}

/** Invariant: a replaced document starts a fresh history; undo never crosses the replacement. */
function forgetHistory(name: string, text: string): void {
  setHistory((prev) => ({
    ...prev,
    [name]: { past: [], future: [], present: text },
  }));
}

/** Discard unsaved editor edits back to the last write; the file is untouched. */
export function revertToSaved(name: string): void {
  clearPreviewPaint();
  const snapshot = saved()[name];
  if (snapshot === undefined) return;
  setDoc(name, snapshot);
  forgetHistory(name, snapshot);
  forgetRefusals();
  void pushOverlay(name, snapshot);
}

/** Approve the agent's draft: write the previewed text, end the review. The draft never entered the undo stack. */
export async function approveAgentDraft(name: string): Promise<SaveOutcome> {
  const outcome = await writeThemeToDisk(name);
  if (outcome.written) clearAgentDraft(name);
  return outcome;
}

/** Reject the agent's draft: restore the pre-draft text, keeping manual edits made after it arrived. */
export function rejectAgentDraft(name: string): void {
  const pending = pendingAgentDrafts()[name];
  if (pending === undefined) return;
  clearPreviewPaint();
  const next = rejectDraftText(pending.beforeText, pending.draftText, docText(name));
  setDoc(name, next);
  void pushOverlay(name, next);
  clearAgentDraft(name);
}

export async function reloadFromDisk(name: string): Promise<FileState> {
  clearPreviewPaint();
  let text: string | undefined;
  try {
    text = await loadProjectTheme(name);
  } catch (err) {
    noteRefusal(`the file could not be read: ${problemText(err)}`);
    return fileStateOf(name);
  }
  if (text === undefined) return fileStateOf(name);
  const moved = text !== saved()[name];
  setAllTexts(name, text);
  forgetHistory(name, text);
  forgetRefusals();
  void pushOverlay(name, text);
  return moved ? "changed" : "saved";
}

/** Mark written: `saved`/`onDisk` move with `docs`, then re-read registry/brand. */
function markSaved(name: string): void {
  const current = docs()[name];
  if (current === undefined) return;
  setSaved((prev) => ({ ...prev, [name]: current }));
  setOnDisk((prev) => ({ ...prev, [name]: current }));
  refetchThemes();
  refetchBrand();
}

/**
 * What a save did.
 */
export interface SaveOutcome {
  /** Whether the document reached the disk. */
  readonly written: boolean;
  /** Why it did not, when it did not. */
  readonly problem: string | null;
}

/** Write to disk, refusing when the file no longer holds what the studio last wrote. */
const [saveCopyRequest, setSaveCopyRequest] = createSignal<string | null>(null);

export function pendingSaveCopy(): string | null {
  return saveCopyRequest();
}

export function closeSaveCopy(): void {
  setSaveCopyRequest(null);
}

export async function saveThemeToDisk(name: string): Promise<SaveOutcome> {
  if (pendingAgentDrafts()[name] !== undefined) {
    const problem = pendingDraftSaveProblem(name);
    noteRefusal(problem);
    return { written: false, problem };
  }
  return writeThemeToDisk(name);
}

/** Write the editor document to disk; callers decide whether a pending draft may be committed. */
async function writeThemeToDisk(name: string): Promise<SaveOutcome> {
  if (!projectWritable()) {
    const problem = themeOwnerOnlyMessage(projectTopology()?.designSystem?.name);
    noteRefusal(problem);
    return { written: false, problem };
  }
  seed(name);
  const document = docs()[name];
  if (document === undefined) {
    const problem = "the studio holds no document to write";
    noteRefusal(problem);
    return { written: false, problem };
  }
  if (!hasProjectFile(name)) {
    setSaveCopyRequest(name);
    return { written: false, problem: null };
  }

  let disk: string | undefined;
  try {
    disk = await loadProjectTheme(name);
  } catch (err) {
    const problem = `the file could not be read: ${problemText(err)}`;
    noteRefusal(problem);
    return { written: false, problem };
  }
  if (disk !== undefined) {
    setOnDisk((prev) => ({ ...prev, [name]: disk }));
  }

  const moved = fileMoved(saved()[name], disk) || (disk === undefined && hasProjectFile(name));
  if (moved) {
    const problem = `${name} changed on disk — reload from disk first.`;
    noteRefusal(problem);
    return { written: false, problem };
  }

  let writeError: string | null;
  try {
    writeError = (await saveTheme(name, document)).error;
  } catch (err) {
    const problem = `the file could not be written: ${problemText(err)}`;
    noteRefusal(problem);
    return { written: false, problem };
  }
  if (writeError !== null) {
    noteRefusal(writeError);
    return { written: false, problem: writeError };
  }
  markSaved(name);
  setLastRefused(undefined);
  return { written: true, problem: null };
}

export async function saveLanguageAsProjectTheme(
  sourceName: string,
  targetName: string,
): Promise<SaveOutcome> {
  if (!projectWritable()) {
    const problem = themeOwnerOnlyMessage(projectTopology()?.designSystem?.name);
    noteRefusal(problem);
    return { written: false, problem };
  }
  const trimmed = targetName.trim();
  if (trimmed === "") {
    return { written: false, problem: "Enter a name for the project theme." };
  }
  let alreadyExists: boolean;
  try {
    alreadyExists = (await listProjectThemes()).some((t) => t.name === trimmed);
  } catch (err) {
    return { written: false, problem: `the theme list could not be read: ${problemText(err)}` };
  }
  if (alreadyExists) {
    return {
      written: false,
      problem: `a theme named ${trimmed} already exists`,
    };
  }
  const document = seed(sourceName);
  if (document === undefined) {
    return { written: false, problem: "the studio holds no document to write" };
  }
  let writeError: string | null;
  try {
    writeError = (await saveTheme(trimmed, document)).error;
  } catch (err) {
    return { written: false, problem: `the file could not be written: ${problemText(err)}` };
  }
  if (writeError !== null) {
    return { written: false, problem: writeError };
  }
  revertToSaved(sourceName);
  setAllTexts(trimmed, document);
  forgetHistory(trimmed, document);
  refetchThemes();
  refetchBrand();
  setSaveCopyRequest(null);
  setActiveName(trimmed);
  note(`${sourceName} saved as ${trimmed}.`);
  return { written: true, problem: null };
}

export function hasProjectFile(name: string): boolean {
  const listed = listedTheme(name);
  return listed !== undefined && listed.file !== null;
}

/** Indexed-leaf count per tree identity: `indexTree` re-walks the same tree on every read. */
const composedCounts = new WeakMap<TokenTree, number>();
function composedCount(tree: TokenTree): number {
  const held = composedCounts.get(tree);
  if (held !== undefined) return held;
  const count = Object.values(indexTree(tree).leaves).length;
  composedCounts.set(tree, count);
  return count;
}

/** Authored and composed token counts; both passes are cached per active text/tree, since counts read on every render. */
let authoredCache: { text: string; count: number } | undefined;
export function activeTokenCount(): { authored: number; composed: number } {
  try {
    const text = themeText();
    if (authoredCache?.text !== text) {
      authoredCache = { text, count: authoredLeafCount(text) };
    }
    return { authored: authoredCache.count, composed: composedCount(activeTree()) };
  } catch {
    return { authored: 0, composed: 0 };
  }
}

/** The modes the active theme declares; cached per text, copied so callers cannot mutate the entry. */
let modesCache: { text: string; modes: Mode[] } | undefined;
export function activeModes(): Mode[] {
  const text = themeText();
  if (modesCache?.text !== text) modesCache = { text, modes: declaredModes(text) };
  return [...modesCache.modes];
}

/**
 * The active theme's tree. Invariant: analysis is cached per text
 * (`validateTheme` is pure in the text), and an unparseable document
 * keeps the last valid tree.
 */
let lastValidTree: TokenTree | undefined;
let analysisCache: { text: string; report: ThemeReport } | undefined;
export function activeTree(): TokenTree {
  const text = themeText();
  if (analysisCache?.text !== text) {
    analysisCache = { text, report: analyzeTheme(text) };
  }
  const state = analysisCache.report;
  if (state.tree !== undefined) lastValidTree = state.tree;
  return lastValidTree ?? EMPTY_TREE;
}

/** The ladders of the theme being edited, narrowed once at the store boundary. */
export function activeLadders(): CompositeLadders {
  return compositeLadders(activeTree(), activeMode());
}

export interface ThemeSummary {
  name: string;
  file: string | null;
  origin?: "local" | "brand" | "verbatim";
  tokens: number;
  composed: number;
  dirty: boolean;
  /** File state from the three texts; `changed` (moved on disk) can hold beside `dirty`. */
  state: FileState;
  valid: boolean;
  issues: string[];
  /** One palette strip per declared mode, carrying this theme's own resolved values. */
  swatches: SwatchGroup[];
}

/** Served themes in display order: local first, then alphabetical within each group. */
function themeOrder(): StudioTheme[] {
  const listed = registry() ?? [];
  return [...listed].sort((a, b) => {
    const aLocal = a.file !== null ? 0 : 1;
    const bLocal = b.file !== null ? 0 : 1;
    if (aLocal !== bLocal) return aLocal - bLocal;
    return a.name < b.name ? -1 : a.name > b.name ? 1 : 0;
  });
}

/** One card per theme the project serves, with its editor state attached. */
export function themeSummaries(): ThemeSummary[] {
  return themeOrder().map((theme: StudioTheme) => {
    const text = seed(theme.name) ?? theme.text;
    const state = analyzeTheme(text);
    return {
      name: theme.name,
      file: theme.file,
      origin: theme.origin,
      tokens: authoredLeafCount(text),
      composed: state.tree ? composedCount(state.tree) : 0,
      dirty: docs()[theme.name] !== saved()[theme.name],
      state: fileStateOf(theme.name),
      valid: state.error === undefined && state.issues.length === 0,
      issues: [
        ...(state.error ? [state.error] : []),
        ...state.issues.map((issue) => `${issue.path || "(document)"}: ${issue.message}`),
      ],
      swatches: summarySwatches(text),
    };
  });
}

/** Judge the current document; a broken one arrived from outside (the gate blocks new breaks). */
createEffect(() => {
  const name = activeName();
  const text = seed(name);
  if (text === undefined) {
    setBuildFailure(undefined);
    return;
  }
  const failure = documentFailure(text);
  setBuildFailure(
    failure === undefined
      ? undefined
      : `${name} does not build: ${failure}. The last good stylesheet is ` +
          "still in force — fix the token and the theme comes back.",
  );
});
