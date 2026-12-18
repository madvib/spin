import type { ThemeDocument } from "@spinjs/theme";

/**
 * The overlay: theme names to the documents the studio is editing.
 * State lives on `globalThis` because Vite inlines one copy of this module
 * and `@spinjs/api` resolves another; a module-scope cell would split them.
 */
interface OverlayCell {
  overlay: Record<string, ThemeDocument>;
  listeners: Set<() => void>;
  /** The disk documents, noted by whoever generates from them. */
  disk: Record<string, ThemeDocument>;
  /** Bridge file shared with other processes (daemon/Vite), when bound. */
  overlayFile?: string;
  /** Epoch ms of the most recent Studio heartbeat ping. */
  studioLastPing?: number;
}

const CELL_KEY = "__spin_theme_overlay__";

function cell(): OverlayCell {
  const globals = globalThis as unknown as Record<
    string,
    OverlayCell | undefined
  >;
  return (globals[CELL_KEY] ??= {
    overlay: {},
    listeners: new Set(),
    disk: {},
  });
}

export function onOverlayChange(listener: () => void): () => void {
  const listeners = cell().listeners;
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Deep-copy a document map so neither side aliases the other's objects. */
function cloneDocuments(
  documents: Record<string, ThemeDocument>,
): Record<string, ThemeDocument> {
  return Object.fromEntries(
    Object.entries(documents).map(([name, document]) => [name, structuredClone(document)]),
  );
}

function announce(): void {
  // Snapshot: a listener may unsubscribe itself. One throwing must not
  // starve the rest, so collect the first error and rethrow after all run.
  let firstError: unknown;
  for (const listener of new Set(cell().listeners)) {
    try {
      listener();
    } catch (error) {
      firstError ??= error;
    }
  }
  if (firstError !== undefined) throw firstError;
}

let pendingPersist: Promise<void> | undefined;

/** Resolves when the latest bridge write has landed (tests, shutdown). */
export async function flushOverlayBridge(): Promise<void> {
  while (pendingPersist !== undefined) {
    const current = pendingPersist;
    await current;
    if (pendingPersist === current) pendingPersist = undefined;
  }
}

function persistOverlay(): void {
  const file = cell().overlayFile;
  if (file === undefined) return;
  pendingPersist = (async () => {
    try {
      const { mkdir, rename, unlink, writeFile } = await import("node:fs/promises");
      const { dirname } = await import("node:path");
      if (Object.keys(cell().overlay).length === 0) {
        await unlink(file).catch(() => {});
        return;
      }
      await mkdir(dirname(file), { recursive: true });
      const tmp = `${file}.tmp-${process.pid}`;
      await writeFile(tmp, JSON.stringify(cell().overlay));
      await rename(tmp, file);
    } catch {
      // The bridge is best-effort; in-process state stands without it.
    }
  })();
}

/**
 * Bind the cross-process bridge file and adopt whatever another process
 * (daemon, MCP) has published into it. Adoption never writes back.
 */
export async function bindOverlayFile(path: string): Promise<void> {
  cell().overlayFile = path;
  try {
    const { readFile } = await import("node:fs/promises");
    const text = await readFile(path, "utf8");
    cell().overlay = cloneDocuments(JSON.parse(text) as Record<string, ThemeDocument>);
  } catch {
    // Absent or unreadable bridge file: start clean.
  }
}

/** Replace the overlay from the bridge file (the holding process changed it). */
export function adoptOverlay(themes: Record<string, ThemeDocument>): void {
  cell().overlay = cloneDocuments(themes);
  announce();
}

export function setOverlay(themes: Record<string, ThemeDocument>): void {
  cell().overlay = cloneDocuments(themes);
  announce();
  void persistOverlay();
}

export function clearOverlay(): void {
  cell().overlay = {};
  announce();
  void persistOverlay();
}

/** The overlay as it stands, or an empty object when nothing is open. */
export function overlayThemes(): Record<string, ThemeDocument> {
  return cloneDocuments(cell().overlay);
}

export function hasOverlay(): boolean {
  return Object.keys(cell().overlay).length > 0;
}

/**
 * Note disk documents by merge, not replace: a generate must not wipe a
 * note a save just made for a theme this plugin does not know. Copied, so
 * a caller mutating its documents later cannot rewrite what "saved" means.
 */
export function noteDiskDocuments(
  documents: Record<string, ThemeDocument>,
): void {
  cell().disk = { ...cell().disk, ...cloneDocuments(documents) };
}

/** Forget one noted document after its file is removed. */
export function forgetDiskDocument(name: string): void {
  const { [name]: _forgotten, ...rest } = cell().disk;
  cell().disk = rest;
}

/** Refresh one noted document after a save rewrites it. */
export function noteDiskDocument(name: string, text: string): void {
  try {
    cell().disk = {
      ...cell().disk,
      [name]: JSON.parse(text) as ThemeDocument,
    };
  } catch {
    // Unparseable text never reached disk as a document; leave the note.
  }
}

/** Key-sorted stringify, so key order alone never reads as a difference. */
function stableStringify(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`;
  if (typeof value === "object" && value !== null) {
    const entries = Object.entries(value).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
    return `{${entries.map(([key, entry]) => `${JSON.stringify(key)}:${stableStringify(entry)}`).join(",")}}`;
  }
  return JSON.stringify(value) ?? "undefined";
}

/** The overlaid names whose documents differ from disk. */
export function overlayDirty(): string[] {
  const { overlay, disk } = cell();
  return Object.keys(overlay).filter((name) => {
    const onDisk = disk[name];
    if (onDisk === undefined) return true;
    return stableStringify(overlay[name]) !== stableStringify(onDisk);
  });
}

/**
 * Drop one overlay document a disk edit has overtaken, when the studio has
 * not edited it since its snapshot. Runs before the next generate re-notes
 * disk, so the comparison is against the snapshot the overlay was taken
 * from. Dirty entries (unsaved studio work) stay.
 */
export function evictCleanOverlay(name: string): boolean {
  const { overlay, disk } = cell();
  const over = overlay[name];
  const onDisk = disk[name];
  if (over === undefined || onDisk === undefined) return false;
  if (stableStringify(over) !== stableStringify(onDisk)) return false;
  delete overlay[name];
  announce();
  void persistOverlay();
  return true;
}

/**
 * The theme documents the preset should generate for: the overlay merged
 * per-theme over the caller's documents, so themes being edited win and
 * the rest still resolve from disk.
 */
export function resolveThemes(
  documents: Record<string, ThemeDocument>,
): Record<string, ThemeDocument> {
  if (!hasOverlay()) return documents;
  return { ...documents, ...overlayThemes() };
}

export function noteStudioHeartbeat(): void {
  cell().studioLastPing = Date.now();
}

/** Clear Studio presence, e.g. on a deliberate reset in tests or lifecycle code. */
export function clearStudioPresence(): void {
  delete cell().studioLastPing;
}

export function isStudioActive(ttlMs = 15_000): boolean {
  const last = cell().studioLastPing;
  return last !== undefined && Date.now() - last < ttlMs;
}
