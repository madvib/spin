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
import type { Mode, TokenTree } from "@spinjs/theme";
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
import { spinClient } from "./client.ts";
import { canEditTheme } from "./write-policy.ts";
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

/**
 * Every theme the project serves, at load. Refresh is explicit: the user picks it up.
 * Module scope, because there is no server: the studio is a static bundle,
 * so the browser is the only place this ever runs.
 */
const [registryData, { refetch: refetchResource }] = createResource(listProjectThemes);

/** The registry, or `undefined` before it answers. A background refetch
 * keeps the resolved list on screen: `<Suspense>` must not tear the route
 * tree down for data it already has. */
export function registry() {
  return live(registryData);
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
  const pingStudio = () => {
    void spinClient()
      .then((c) => c.overlay.studioPing({}))
      .catch(() => {});
    void pullExternalOverlayDrafts(
      (name) => docs()[name],
      (name, formatted) => {
        const before = docs()[name] ?? seed(name) ?? "";
        noteAgentDraft(name, before, formatted);
        setDocs((prev) => ({ ...prev, [name]: formatted }));
      },
    );
  };
  pingStudio();
  globalThis.setInterval(pingStudio, PING_MS);
}

/**
 * The project the daemon serves.
 *
 * A project is a place on disk with a `spin/` directory in it, and the
 * daemon is the only one who can look. The studio asks rather than
 * assumes: a folder that is not a project renders exactly like one until
 * something writes to it and fails.
 */
const [projectData, { refetch: refetchProjectResource }] = createResource(currentProject);

/** The project the daemon serves, or `undefined` before it answers. A
 * background refetch keeps the resolved project on screen. */
export function project(): ProjectReport | undefined {
  return live(projectData);
}

/** The topology the daemon resolved, when it answered. */
export function projectTopology(): ProjectTopology | undefined {
  return project()?.topology;
}

/** Which side of the design-system boundary this project sits on. */
export function projectRole(): "design-system" | "consumer" {
  return projectTopology()?.role ?? "design-system";
}

/** Whether this project may write its themes. Consuming apps inherit upstream. */
export function projectWritable(): boolean {
  return projectTopology()?.writable ?? true;
}

/** Upstream themes stay read-only; a consumer's local fork is its own file. */
export function activeThemeWritable(): boolean {
  const theme = registry()?.find((entry) => entry.name === activeName());
  return canEditTheme(projectWritable(), theme);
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
  const fallback = (local[0] ?? listed[0])!.name;
  if (!seated) {
    seated = true;
    if (local.length > 0 && !local.some((theme) => theme.name === activeName())) {
      setActiveName(local[0]!.name);
      return;
    }
    if (!served.has(activeName())) setActiveName(fallback);
    return;
  }
  if (!served.has(activeName())) setActiveName(fallback);
});

/**
 * The component registry, read once and shared.
 *
 * The side list and the component page both need it, and a resource per
 * caller would fetch the payload twice for one page load.
 */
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

const THEME_KEY = "spin-theme";
const MODE_KEY = "spin-mode";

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
  setDocs((prev) => ({ ...prev, [name]: text }));
  setSaved((prev) => ({ ...prev, [name]: text }));
  setOnDisk((prev) => ({ ...prev, [name]: text }));
}

/** Seed the editor from the registry entry when it first becomes visible. */
export function seed(name: string): string | undefined {
  const fromDisk = registry()?.find((theme: StudioTheme) => theme.name === name)?.text;
  if (fromDisk === undefined) return docs()[name];
  if (docs()[name] === undefined) setAllTexts(name, fromDisk);
  return docs()[name] ?? fromDisk;
}

/** True when the editor holds edits that have not been written to disk. */
export function isDirty(name: string): boolean {
  seed(name);
  return docs()[name] !== saved()[name];
}

/**
 * What the studio knows about a theme's file.
 *
 * The edited text, the last written text, and the text the file holds —
 * three texts, one answer. The answer is what the status line reads and
 * what the card wears.
 */
export function fileStateOf(name: string): FileState {
  seed(name);
  return fileState(docs()[name], saved()[name], onDisk()[name]);
}

/**
 * Whether the file moved under the studio.
 *
 * The file holds something the studio did not write: another tool saved it,
 * a branch was checked out, a second tab wrote it. The editor's own document
 * is the author's and is left alone — but the file is no longer the thing the
 * studio last wrote, and writing over it would destroy a change the studio
 * never saw.
 *
 * This is the world's fact, not the author's: it can hold while the editor
 * holds unsaved edits, and when it does, the save that would overwrite the
 * file has to be refused.
 */
export function divergedFromDisk(name: string): boolean {
  seed(name);
  return fileMoved(saved()[name], onDisk()[name]);
}

/** What the editor shows for the active theme. */
export function themeText(): string {
  return seed(activeName()) ?? "";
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
  return history()[name] ?? { past: [], future: [], present: seed(name) ?? "" };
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

/**
 * What the studio last refused, and what it last found broken.
 *
 * The refusal is what the author did most recently; the failure is what the
 * document is. The refusal comes first: it is the answer to the gesture the
 * author has just made, and the failure is the standing condition behind
 * it.
 */
export function lastRefusal(): string | undefined {
  const path = lastRefused();
  const message = path === undefined ? undefined : refusals()[activeName()]?.[path];
  return message ?? buildFailure();
}

/**
 * Why this token's value was refused, when it was.
 *
 * Addressed by the token's path — `radius.none` — which is the path the
 * control that edits it carries, so the message can be read where the value
 * is shown.
 */
export function refusalFor(path: string): string | undefined {
  return refusals()[activeName()]?.[path];
}

/**
 * Record why an edit did not land — the gate or the document says so.
 *
 * A refusal that is about no particular token is kept under the empty path:
 * it is the studio's own sentence about the last thing it did, and the
 * banner is what reads it.
 */
export function noteRefusal(message: string): void {
  refuse(message, "");
}

/**
 * Record a refusal, and where it belongs.
 *
 * The token's message is dropped when the value lands — a refusal about a
 * value that is now in the document is a stale sentence.
 */
function refuse(message: string, path: string): void {
  const theme = activeName();
  setRefusals((prev) => ({
    ...prev,
    [theme]: { ...prev[theme], [path]: message },
  }));
  setLastRefused(path);
}

/** The token's refusal is stale once the value it was about has landed. */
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

/**
 * A refusal is about a gesture, and a gesture that was undone is not
 * standing: the document went back to a state the gate would have taken,
 * so the sentence about the refused value is a stale one.
 */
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

/**
 * What the studio last did about a theme's file.
 *
 * The refusal says what went wrong; this says what was done about it — the
 * file reloaded, the unsaved edits dropped. It is the other half of the same
 * conversation, and it is said beside the state rather than in place of it.
 */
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
/** Dismiss the notice before its time. */
export function dismissNotice(): void {
  globalThis.clearTimeout(noticeTimer);
  setNotice(undefined);
}

/** Dismiss the standing refusal. */
export function dismissRefusal(): void {
  const theme = activeName();
  setRefusals((prev) => {
    const forTheme = prev[theme];
    if (forTheme === undefined || forTheme[""] === undefined) return prev;
    const next = { ...forTheme };
    delete next[""];
    return { ...prev, [theme]: next };
  });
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
  const refused = editRefusal(docs()[name] ?? seed(name) ?? "", next, touched);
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
  const before = docs()[name] ?? seed(name) ?? "";
  if (at.present === next) return true;
  setHistory((prev) => ({
    ...prev,
    [name]: {
      past: [...at.past, before].slice(-UNDO_LIMIT),
      future: [],
      present: next,
    },
  }));
  setDocs((prev) => ({ ...prev, [name]: next }));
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

export function undo(): void {
  clearPreviewPaint();
  const name = activeName();
  const at = historyFor(name);
  const previous = at.past[at.past.length - 1];
  if (previous === undefined) return;
  setHistory((prev) => ({
    ...prev,
    [name]: {
      past: at.past.slice(0, -1),
      future: [at.present, ...at.future],
      present: previous,
    },
  }));
  setDocs((prev) => ({ ...prev, [name]: previous }));
  forgetRefusals();
  void pushOverlay(name, previous);
}

export function redo(): void {
  clearPreviewPaint();
  const name = activeName();
  const at = historyFor(name);
  const next = at.future[0];
  if (next === undefined) return;
  setHistory((prev) => ({
    ...prev,
    [name]: {
      past: [...at.past, at.present],
      future: at.future.slice(1),
      present: next,
    },
  }));
  setDocs((prev) => ({ ...prev, [name]: next }));
  forgetRefusals();
  void pushOverlay(name, next);
}

/**
 * The history a theme keeps after its document was replaced.
 *
 * A document that was replaced is not an edit: the edits that led to it
 * are gone with it, and a stack that still held them would undo into a
 * document nobody is looking at any more.
 */
function forgetHistory(name: string, text: string): void {
  setHistory((prev) => ({
    ...prev,
    [name]: { past: [], future: [], present: text },
  }));
}

/**
 * Discards the editor text since the last write.
 *
 * The author's own undo: the edits that were never written are dropped and
 * the document goes back to what the file last held. The file is not
 * touched — this is about what the editor shows.
 */
export function revertToSaved(name: string): void {
  clearPreviewPaint();
  const snapshot = saved()[name];
  if (snapshot === undefined) return;
  setDocs((prev) => ({ ...prev, [name]: snapshot }));
  forgetHistory(name, snapshot);
  forgetRefusals();
  void pushOverlay(name, snapshot);
}

/**
 * Approves the agent's draft: the previewed text is written, the review ends.
 *
 * The draft was never pushed onto the manual undo stack, so nothing is
 * unwound — the save carries the previewed document to disk as-is.
 */
export async function approveAgentDraft(name: string): Promise<SaveOutcome> {
  const outcome = await saveThemeToDisk(name);
  if (outcome.written) clearAgentDraft(name);
  return outcome;
}

/**
 * Rejects the agent's draft: the editor returns to what it held before.
 *
 * Restoring the pre-draft text (rather than the saved file) keeps unsaved
 * manual edits the draft arrived over; the preview follows the editor back.
 */
export function rejectAgentDraft(name: string): void {
  const pending = pendingAgentDrafts()[name];
  if (pending === undefined) return;
  clearPreviewPaint();
  setDocs((prev) => ({ ...prev, [name]: pending.beforeText }));
  void pushOverlay(name, pending.beforeText);
  clearAgentDraft(name);
}

export async function reloadFromDisk(name: string): Promise<FileState> {
  clearPreviewPaint();
  const text = await loadProjectTheme(name);
  if (text === undefined) return fileStateOf(name);
  const moved = text !== saved()[name];
  setAllTexts(name, text);
  forgetHistory(name, text);
  forgetRefusals();
  void pushOverlay(name, text);
  return moved ? "changed" : "saved";
}

/** Mark written: `saved`/`onDisk` move with `docs`, then re-read registry/brand. */
export function markSaved(name: string): void {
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

/** Opens the save-as-project-theme dialog for a read-only theme. */
export function openSaveCopy(name: string): void {
  setSaveCopyRequest(name);
}

export function closeSaveCopy(): void {
  setSaveCopyRequest(null);
}

export async function saveThemeToDisk(name: string): Promise<SaveOutcome> {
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

  const result = await saveTheme(name, document);
  if (result.error !== null) {
    noteRefusal(result.error);
    return { written: false, problem: result.error };
  }
  markSaved(name);
  setLastRefused(undefined);
  return { written: true, problem: null };
}

export async function saveLanguageAsProjectTheme(
  sourceName: string,
  targetName: string,
): Promise<SaveOutcome> {
  const trimmed = targetName.trim();
  if (trimmed === "") {
    return { written: false, problem: "Enter a name for the project theme." };
  }
  const listed = await listProjectThemes();
  if (listed.some((t) => t.name === trimmed)) {
    return {
      written: false,
      problem: `a theme named ${trimmed} already exists`,
    };
  }
  const document = docs()[sourceName] ?? seed(sourceName);
  if (document === undefined) {
    return { written: false, problem: "the studio holds no document to write" };
  }
  const result = await saveTheme(trimmed, document);
  if (result.error !== null) {
    return { written: false, problem: result.error };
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
  const listed = registry()?.find((theme) => theme.name === name);
  return listed !== undefined && listed.file !== null;
}

/**
 * How many tokens the active theme's document authors, and how many the
 * parse emits from them.
 *
 * The authored count is the document's `$value` nodes; the composed count
 * is the indexed leaves after composites fan out. The bar shows both, so
 * the expansion is explained rather than hidden.
 */
export function activeTokenCount(): { authored: number; composed: number } {
  try {
    return {
      authored: authoredLeafCount(themeText()),
      composed: Object.values(indexTree(activeTree()).leaves).length,
    };
  } catch {
    return { authored: 0, composed: 0 };
  }
}

/** The modes the active theme declares. */
export function activeModes(): Mode[] {
  return declaredModes(themeText());
}

/**
 * The active theme's tree, narrowed once at the store boundary.
 *
 * A mid-keystroke document may not parse; the last valid tree holds until
 * the author repairs it, so routes read a tree and never a maybe-tree.
 */
let lastValidTree: TokenTree | undefined;
export function activeTree(): TokenTree {
  const state = analyzeTheme(themeText());
  if (state.tree !== undefined) lastValidTree = state.tree;
  return lastValidTree ?? EMPTY_TREE;
}

/** The ladders of the theme being edited, narrowed once at the store boundary. */
export function activeLadders(): CompositeLadders {
  return compositeLadders(activeTree(), activeMode());
}

/** The preview component selection, read from the active theme's raw text. */
export function activeComponents(): string[] | undefined {
  try {
    const doc = JSON.parse(themeText()) as Record<string, unknown>;
    const spin = ((doc["$extensions"] ?? {}) as Record<string, unknown>)["spin"] as
      | Record<string, unknown>
      | undefined;
    const components = spin?.["components"];
    if (
      Array.isArray(components) &&
      components.every((component) => typeof component === "string")
    ) {
      return components as string[];
    }
  } catch {
    return undefined;
  }
  return undefined;
}

export interface ThemeSummary {
  name: string;
  file: string | null;
  origin?: "local" | "brand" | "verbatim";
  tokens: number;
  composed: number;
  dirty: boolean;
  /**
   * What the file holds, as far as the studio knows.
   *
   * `changed` means the file moved under the studio: the author has no
   * unsaved edits, and the file is not what they last wrote. It is the
   * state a card wears beside "unsaved", because the two can hold at once
   * and the one that is not the author's own is the one that is easiest
   * to miss.
   */
  state: FileState;
  valid: boolean;
  issues: string[];
  /**
   * The palette as strips, one per mode the theme declares.
   *
   * The same curated rows the overview's palette card uses, because a strip
   * of the colours a theme is *for* is a different question from "which
   * tokens happen to be colours" — and answering the second one twice, here
   * and on the card, is how the two answers start to disagree. Each group
   * carries ITS theme's resolved values: a summary sits beside every other
   * theme, and a utility would paint all of them with the active one.
   */
  swatches: SwatchGroup[];
}

/**
 * The served themes in display order.
 *
 * Local themes first, then the rest, alphabetically within each: the order
 * is the registry's own, and nothing in the repo seats it.
 */
export function themeOrder(): StudioTheme[] {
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
    const leaves = state.tree ? Object.values(indexTree(state.tree).leaves) : [];
    return {
      name: theme.name,
      file: theme.file,
      origin: theme.origin,
      tokens: authoredLeafCount(text),
      composed: leaves.length,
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
