/** Pending agent-draft review rules shared by the Studio store. */

/** The refusal shown when the author tries an ordinary save over a pending draft. */
export function pendingDraftSaveProblem(name: string): string {
  return `"${name}" has a pending agent draft — use Approve & Save to keep it, or Reject before saving.`;
}

const MISSING = Symbol("missing");

type Json = null | boolean | number | string | Json[] | { [key: string]: Json };

function isRecord(value: unknown): value is Record<string, Json> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function same(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (typeof a === "number" && typeof b === "number" && Number.isNaN(a) && Number.isNaN(b)) {
    return true;
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((value, index) => same(value, b[index]));
  }
  if (isRecord(a) && isRecord(b)) {
    const keys = Object.keys(a);
    if (keys.length !== Object.keys(b).length) return false;
    return keys.every((key) => Object.hasOwn(b, key) && same(a[key], b[key]));
  }
  return false;
}

function clone<T>(value: T): T {
  return value === MISSING ? value : structuredClone(value) as T;
}

/** Apply only edits the author made after the draft onto the pre-draft document. */
function mergeReject(base: Json | typeof MISSING, draft: Json | typeof MISSING, current: Json | typeof MISSING): Json | typeof MISSING {
  if (same(current, draft)) return clone(base);
  if (same(draft, base)) return clone(current);
  if (base === MISSING || draft === MISSING || current === MISSING) return clone(current);
  if (Array.isArray(base) && Array.isArray(draft) && Array.isArray(current)) {
    const length = Math.max(base.length, draft.length, current.length);
    const out: Json[] = [];
    for (let index = 0; index < length; index++) {
      const value = mergeReject(base[index] ?? MISSING, draft[index] ?? MISSING, current[index] ?? MISSING);
      if (value !== MISSING) out.push(value);
    }
    return out;
  }
  if (isRecord(base) && isRecord(draft) && isRecord(current)) {
    const keys = new Set([...Object.keys(base), ...Object.keys(draft), ...Object.keys(current)]);
    const out: Record<string, Json> = {};
    for (const key of [...keys].sort()) {
      const value = mergeReject(
        Object.hasOwn(base, key) ? base[key]! : MISSING,
        Object.hasOwn(draft, key) ? draft[key]! : MISSING,
        Object.hasOwn(current, key) ? current[key]! : MISSING,
      );
      if (value !== MISSING) out[key] = value;
    }
    return out;
  }
  return clone(current);
}

/** Reject a draft while keeping manual edits made after it arrived. */
export function rejectDraftText(
  beforeText: string,
  draftText: string,
  currentText: string,
): string {
  if (currentText === draftText) return beforeText;
  let base: unknown;
  let draft: unknown;
  let current: unknown;
  try {
    base = JSON.parse(beforeText);
    draft = JSON.parse(draftText);
    current = JSON.parse(currentText);
  } catch {
    return beforeText;
  }
  const merged = mergeReject(base as Json, draft as Json, current as Json);
  if (merged === MISSING) return beforeText;
  const newline = beforeText.endsWith("\n") ? "\n" : "";
  return `${JSON.stringify(merged, null, 2)}${newline}`;
}
