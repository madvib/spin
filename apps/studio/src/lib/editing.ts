import {
  applyEdits,
  createToken as insertToken,
  deleteToken as dropToken,
} from "./theme";
import type { EditSlot } from "./theme";
import { activeMode, activeThemeWritable, noteRefusal, projectTopology, setThemeText, themeText } from "./store";
import { facesOf, fontFaceKey, type SpinFontDeclaration } from "./fonts";
/** A consumer app inspects upstream tokens; writes belong in the design system. */
function refuseUpstream(): boolean {
  if (activeThemeWritable()) return false;
  noteRefusal(
    `Read-only upstream design system (${projectTopology()?.designSystem?.name ?? "external"}) — edit tokens in the design system project.`,
  );
  return true;
}

function activeSlot(): EditSlot {
  return activeMode() === "dark" ? "dark" : "base";
}

/** Run a document write; a refusal is reported and yields no document. */
function attempt(write: () => string): string | undefined {
  try {
    return write();
  } catch (err) {
    noteRefusal(err instanceof Error ? err.message : String(err));
    return undefined;
  }
}

/** Commit a document as the named token edits; true iff the document moved. */
function commit(next: string, paths: readonly (readonly string[])[]): boolean {
  const before = themeText();
  setThemeText(next, paths.map((path) => path.join(".")));
  return themeText() !== before;
}

/** One edit, as the controls spell it: a DTCG path and the value to write. */
export interface TokenEdit {
  path: string[];
  value: string;
}

/** Apply token edits as one batch (all or nothing); slot defaults to the active mode. */
export function editTokens(
  edits: readonly TokenEdit[],
  mode?: EditSlot,
): boolean {
  if (refuseUpstream()) return false;
  const next = attempt(() => applyEdits(themeText(), edits, mode ?? activeSlot()));
  return next === undefined ? false : commit(next, edits.map((edit) => edit.path));
}

/** Apply one token edit, into `mode`'s slot when the caller names one. */
export function editToken(
  path: string[],
  value: string,
  mode?: EditSlot,
): boolean {
  return editTokens([{ path, value }], mode);
}

/** Create a token at a new path; fails without moving the document if the path is taken. */
export function createToken(
  path: string[],
  type: string,
  value: string,
): boolean {
  if (refuseUpstream()) return false;
  const next = attempt(() => insertToken(themeText(), path, type, value));
  return next === undefined ? false : commit(next, [path]);
}

/** Create the token, or edit it if it already exists. */
export function upsertToken(
  path: string[],
  type: string,
  value: string,
  mode?: EditSlot,
): boolean {
  return pathExists(themeText(), path)
    ? editToken(path, value, mode)
    : createToken(path, type, value);
}

/**
 * Remove a token from the working document so the element or component falls
 * back to its ladder or shared scale.
 */
export function removeToken(path: readonly string[]): boolean {
  if (refuseUpstream()) return false;
  const before = themeText();
  if (!pathExists(before, path)) return false;
  const next = attempt(() => dropToken(before, path));
  return next === undefined ? false : commit(next, [path]);
}

function pathExists(text: string, path: readonly string[]): boolean {
  let node: unknown;
  try {
    node = JSON.parse(text);
  } catch {
    return false;
  }
  for (const segment of path) {
    if (typeof node !== "object" || node === null) return false;
    node = (node as Record<string, unknown>)[segment];
  }
  return node !== undefined;
}

export function editFontFamily(
  path: readonly string[],
  stack: string,
  font?: SpinFontDeclaration,
): boolean {
  if (refuseUpstream()) return false;
  const next = attempt(() => {
    let text = applyEdits(themeText(), [{ path: [...path], value: stack }], activeSlot());
    if (font !== undefined) {
      const doc = JSON.parse(text) as Record<string, unknown>;
      const ext = ((doc["$extensions"] ?? {}) as Record<string, unknown>);
      const spin = ((ext["spin"] ?? {}) as Record<string, unknown>);
      const key = fontFaceKey(font);
      spin["fonts"] = [
        ...facesOf(text).filter((entry) => fontFaceKey(entry) !== key),
        { ...font },
      ];
      ext["spin"] = spin;
      doc["$extensions"] = ext;
      text = `${JSON.stringify(doc, null, 2)}\n`;
    }
    return text;
  });
  return next === undefined ? false : commit(next, [path]);
}
