type RuntimeSyntax = Pick<
  typeof import("@spinjs/components/runtime"),
  "classTokens" | "expandVariantGroups" | "parse" | "stripStyle"
>;

let syntaxCache: RuntimeSyntax | undefined | null;
async function syntax(): Promise<RuntimeSyntax | undefined> {
  if (syntaxCache === undefined) {
    syntaxCache = await import("@spinjs/components/runtime").catch(() => null) ?? null;
  }
  return syntaxCache ?? undefined;
}

function splitTokens(text: string, runtime: RuntimeSyntax | undefined): string[] {
  const expanded = runtime === undefined ? text : runtime.expandVariantGroups(text);
  return expanded.split(/\s+/).filter((token) => token.length > 0);
}
import { relative } from "node:path";
import type { UserShortcuts } from "@unocss/core";
import { engineAnswers } from "@spinjs/preset";
import {
  deriveVocabulary,
  hostVariantStatus,
  projectUtilitiesMode,
  rawTypeSeverity,
  type RawTypeSeverity,
  resolveFileZone,
  suggestTypeStyle,
  tiersForFamilies,
  zoneDenies,
  zoneKindOf,
  type ZoneVocabulary,
} from "@spinjs/diagnostics";
import type { ContentMap } from "./content.ts";
import {
  parseTokens,
  type ThemeDocument,
} from "@spinjs/theme";

/**
 * The build's unknown-class error (`strictClasses`).
 *
 * The generator reports which tokens resolved (`matched`); the sources say
 * which classes the author wrote. One pass classifies every worn token against
 * both the closed vocabulary and the project's zone policy.
 */

export interface StrictClassesInput {
  /** Every scanned source, keyed by absolute path. */
  readonly files: ContentMap;
  /**
   * The scanned sources that belong to the project under the root.
   *
   * The toolchain's own sources (kit, primitive examples, machine
   * recipes) are content in every app so their utilities resolve,
   * but they are not the project's to answer for: the preset ships
  * no compositions and each app declares its own, so judging
  * internal files by the app's shortcuts would flag the
  * toolchain's vocabulary as the project's typo. Only files at
  * or under the root are checked; the toolchain's own tree is
  * covered by `scripts/uno-class-check.ts` instead.
   */
  /** The tokens the generator resolved. */
  readonly matched: ReadonlySet<string>;
  /** The themes the sheet was generated from. */
  readonly themes: Record<string, ThemeDocument>;
  /** The project's own shortcuts, as passed to the preset. */
  readonly shortcuts?: UserShortcuts;
  /** The flag's spelling: error always, error in builds, or silence. */
  readonly strict?: boolean;
  /**
   * How removed raw type utilities (`text-*` sizes, `font-*`
   * families/weights) report. Omitted, the migration window decides: warn
   * before the gate minor, error after it. A genuine typo is an error either
   * way — the window covers the rename, not the vocabulary.
   */
  readonly rawType?: RawTypeSeverity;
  /** Whether the sheet is served or built. */
  readonly envMode: "dev" | "build";
  /** The project root the file paths are read against. */
  readonly root: string;
  /** Where the dev warning goes. Builds throw instead. */
  readonly report: (message: string) => void;
  /** Local helper classes scoped inside each `.spin` `<style>` block, keyed by project-relative path. */
  readonly scopedClasses?: ReadonlyMap<string, ReadonlySet<string>>;
  /** `:host(.variant)` classes scoped by the custom-element tag that declares them. */
  readonly hostVariantsByTag?: ReadonlyMap<string, ReadonlySet<string>>;
}

/** One class that generates no CSS, and where it was written. */
export interface DeadClass {
  readonly file: string;
  readonly cls: string;
  readonly suggestion: string | undefined;
  /** The shortcut that spends the dead class, when that is the problem. */
  readonly shortcut: string | undefined;
  /**
   * Whether the class is a removed raw type utility travelling under the
   * migration window: it warns while the window is open and errors past
   * the gate, where every other dead class errors in builds either way.
   */
  readonly removedType?: boolean;
}

/**
 * Fail the build on classes the theme cannot produce, or warn in dev.
 *
 * `strict === false` restores silence. Otherwise a production build (or an
 * explicit `true`) throws with every dead class; the dev server reports the
 * same payload and keeps serving. Removed raw type utilities follow the
 * migration window instead: they warn while the window is open, even in a
 * production build, and join the error past the gate.
 */
export interface ZoneViolation {
  readonly file: string;
  readonly cls: string;
}

export interface StrictAnalysis {
  readonly dead: DeadClass[];
  readonly zoned: ZoneViolation[];
}

/**
 * Fail the build on dead classes or host-zone paint violations, or warn in dev.
 *
 * Runs one vocabulary + file-scan pass producing both findings together so
 * dead-class warnings/errors never hide zone violations.
 */
export async function checkStrictClasses(input: StrictClassesInput): Promise<void> {
  if (input.strict === false) return;
  const { dead, zoned } = await analyzeStrictClasses(input);
  const messages: string[] = [];
  if (dead.length > 0) {
    const windowed = rawTypeSeverity(input.rawType);
    if (windowed === "warn") {
      const removed = dead.filter((entry) => isRemovedTypeEntry(entry));
      const rest = dead.filter((entry) => !isRemovedTypeEntry(entry));
      if (removed.length > 0) input.report(formatStrictClassesError(removed));
      if (rest.length > 0) messages.push(formatStrictClassesError(rest));
    } else {
      messages.push(formatStrictClassesError(dead));
    }
  }
  if (zoned.length > 0) messages.push(formatZoneError(zoned));
  if (messages.length === 0) return;
  const combined = messages.join("\n");
  if (input.strict === true || input.envMode === "build") {
    throw new Error(combined);
  }
  input.report(combined);
}

/** Whether a dead class travels under the raw-type migration window. */
function isRemovedTypeEntry(entry: DeadClass): boolean {
  return entry.removedType === true;
}

/** Every dead class and zone violation in one pass over the project's sources. */
export async function analyzeStrictClasses(
  input: Omit<StrictClassesInput, "strict" | "envMode" | "report">,
): Promise<StrictAnalysis> {
  const trees = Object.values(input.themes).flatMap((document) => {
    const parsed = parseTokens(document as Parameters<typeof parseTokens>[0]);
    return parsed.ok ? [parsed.tree] : [];
  });
  const answers = engineAnswers(Object.values(input.themes));
  const oracle = deriveVocabulary({
    trees,
    answers,
    generated: new Set(),
    shortcuts: {
      shortcuts: Object.fromEntries(
        Object.keys(input.shortcuts ?? {}).map((name) => [name, []]),
      ),
      unreadable: false,
    },
  });
  const prefixes = oracle.prefixes;
  const values = oracle.values;
  const vocabulary = new Set<string>([...oracle.utilities, ...oracle.variants]);
  const shortcutNames = new Set(Object.keys(input.shortcuts ?? {}));
  const utilitiesMode = projectUtilitiesMode(input.root);
  const zoneVocab: ZoneVocabulary = {
    variants: oracle.variants,
    hasShortcut: (name) => shortcutNames.has(name),
    tiers: tiersForFamilies(answers.families),
    coreOf: (cls) => coreOf(cls, prefixes),
    ...(input.hostVariantsByTag === undefined ? {} : { hostVariantsByTag: input.hostVariantsByTag }),
  };
  const known = (token: string): boolean => {
    if (input.matched.has(token)) return true;
    if (vocabulary.has(token)) return true;
    const core = coreOf(token, prefixes);
    if (input.matched.has(core)) return true;
    if (vocabulary.has(core)) return true;
    return false;
  };
  const seenDead = new Map<string, Set<string>>();
  const seenZone = new Set<string>();
  const zoned: ZoneViolation[] = [];
  const variantCompounds = new Map<string, Set<string>>();
  for (const [, text] of input.files) {
    for (
      const match of text.matchAll(
        /<([a-z][a-z0-9-]*)[^>]*\svariant\s*=\s*"([^"]*)"/g,
      )
    ) {
      const element = match[1] as string;
      for (const token of (match[2] ?? "").split(/\s+/)) {
        if (token.length === 0) continue;
        const set = variantCompounds.get(token) ?? new Set<string>();
        set.add(`${element}-${token}`);
        variantCompounds.set(token, set);
      }
    }
  }
  const runtime = await syntax();
  for (const [path, text] of input.files) {
    const file = relative(input.root, path).replace(/\\/g, "/");
    if (file.startsWith("..")) continue;
    const hostZoned = utilitiesMode === "layout" && resolveFileZone(input.root, path) === "host";
    const scoped = input.scopedClasses?.get(file);
    for (const { cls, tag } of taggedCandidatesInFile(path, text, runtime)) {
      if (cls.length === 0 || /[{}]/.test(cls) || cls.endsWith("-")) continue;
      const hostStatus = hostVariantStatus(cls, tag, input.hostVariantsByTag);
      if (hostStatus === "match") continue;
      if (scoped?.has(cls) === true) continue;
      const core = coreOf(cls, prefixes);
      if (!core.startsWith("i-") && cls !== "group" && cls !== "peer" && !known(cls)) {
        const compounds = variantCompounds.get(cls);
        const resolvedViaVariant = compounds !== undefined &&
          ([...compounds].some((c) => input.matched.has(c)) || input.matched.has(cls));
        if (!resolvedViaVariant) {
          const files = seenDead.get(cls) ?? new Set<string>();
          files.add(file);
          seenDead.set(cls, files);
        }
      }
      if (hostZoned && zoneDenies("layout", zoneKindOf(cls, zoneVocab))) {
        const key = `${file}\u0000${cls}`;
        if (!seenZone.has(key)) {
          seenZone.add(key);
          zoned.push({ file, cls });
        }
      }
    }
  }
  const suggest = (cls: string): { suggestion: string | undefined; removedType: boolean } => {
    const style = suggestTypeStyle(coreOf(cls, prefixes), values);
    if (style !== undefined) return { suggestion: style, removedType: true };
    return { suggestion: suggestFor(cls, prefixes, vocabulary), removedType: false };
  };
  const dead: DeadClass[] = [];
  for (const [cls, files] of [...seenDead].sort(([a], [b]) => a < b ? -1 : 1)) {
    const { suggestion, removedType } = suggest(cls);
    for (const file of [...files].sort()) {
      dead.push({
        file,
        cls,
        suggestion,
        shortcut: undefined,
        ...(removedType ? { removedType: true as const } : {}),
      });
    }
  }
  for (const [name, value] of Object.entries(input.shortcuts ?? {})) {
    const parts = typeof value === "string"
      ? value.split(/\s+/).filter(Boolean)
      : Array.isArray(value)
      ? (value as readonly unknown[]).filter((part): part is string =>
        typeof part === "string" && part.trim() !== ""
      )
      : [];
    if (parts.length === 0) {
      throw new Error(
        `[spin] Empty shortcut "${name}" is forbidden — shortcuts must expand to real Spin utilities. Exclude legacy non-Spin files via spin/config.json "exclude" instead.`,
      );
    }
    for (const part of parts) {
      if (coreOf(part, prefixes).startsWith("i-")) continue;
      if (known(part)) continue;
      const { suggestion, removedType } = suggest(part);
      dead.push({
        file: "the project configuration",
        cls: part,
        suggestion,
        shortcut: name,
        ...(removedType ? { removedType: true as const } : {}),
      });
    }
  }
  zoned.sort((a, b) => a.file < b.file ? -1 : a.file > b.file ? 1 : a.cls < b.cls ? -1 : 1);
  return { dead, zoned };
}

/** Every class the sources name that nothing produces. */
export async function deadClasses(
  input: Omit<StrictClassesInput, "strict" | "envMode" | "report">,
): Promise<DeadClass[]> {
  return (await analyzeStrictClasses(input)).dead;
}

/** Every skin utility a host template wears under `utilities: "layout"`. */
export async function zoneViolations(
  input: Omit<StrictClassesInput, "strict" | "envMode" | "report">,
): Promise<ZoneViolation[]> {
  return (await analyzeStrictClasses(input)).zoned;
}

/** The error a zone violation fails the build with. */
export function formatZoneError(violations: readonly ZoneViolation[]): string {
  const shown = violations.slice(0, 20);
  const lines = shown.map((entry) =>
    `[spin] \`${entry.cls}\` in ${entry.file} paints in a host template — utilities: "layout" allows layout utilities, primitives, and \`.spin\` components there. Move visual styling into a \`.spin\` component or \`spin/primitives/\`.`
  );
  if (violations.length > shown.length) {
    lines.push(`…and ${violations.length - shown.length} more.`);
  }
  return lines.join("\n");
}

/**
 * The class a variant prefix leaves behind.
 *
 * `hover:bg-primary` is `bg-primary` under a state. A prefix the vocabulary
 * does not know is left alone: `md:flex` is only a variant if `md:` is a
 * breakpoint the theme declares. Mirrors the core's reading exactly.
 */
function coreOf(cls: string, prefixes: ReadonlySet<string>): string {
  const parts = cls.split(":");
  if (parts.length === 1) return cls;
  for (const part of parts.slice(0, -1)) {
    // wind4's attribute variants ride in the preset (`data-[…]:`,
    // `aria-[…]:`, `group-*:`/`peer-*:`): the bracket carries the
    // selector, so any `data-`/`aria-` head is a prefix by shape.
    if (/^(data|aria)-/.test(part)) continue;
    if (/^(group|peer)(-.+)?$/.test(part)) continue;
    if (!prefixes.has(`${part}:`)) return cls;
  }
  return parts[parts.length - 1] as string;
}

/** What to write instead, by edit distance over what the theme produces. */
export function suggestFor(
  cls: string,
  prefixes: ReadonlySet<string>,
  vocabulary: ReadonlySet<string>,
): string | undefined {
  const chain: string[] = [];
  const rest = cls.split(":");
  while (rest.length > 1 && prefixes.has(`${rest[0]}:`)) {
    chain.push(rest.shift() as string);
  }
  const core = rest.join(":");
  const near = nearestSuggestion(core, vocabulary);
  if (near === undefined) return undefined;
  return chain.length === 0 ? near : [...chain, near].join(":");
}

/** The closest producible class, or nothing close enough to offer. */
export function nearestSuggestion(
  cls: string,
  vocabulary: ReadonlySet<string>,
): string | undefined {
  let best: string | undefined;
  let bestDistance = 4;
  for (const candidate of [...vocabulary].sort()) {
    if (Math.abs(candidate.length - cls.length) > 3) continue;
    const distance = editDistance(cls, candidate);
    if (distance < bestDistance) {
      best = candidate;
      bestDistance = distance;
    }
  }
  return best;
}

/** Two names apart, by insertions, deletions, and swaps. */
function editDistance(a: string, b: string): number {
  const previous = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let diagonal = previous[0] as number;
    previous[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const above = previous[j] as number;
      previous[j] = Math.min(
        (previous[j - 1] as number) + 1,
        above + 1,
        diagonal + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
      diagonal = above;
    }
  }
  return previous[b.length] as number;
}

/** The error a dead class fails the build with. */
export function formatStrictClassesError(dead: readonly DeadClass[]): string {
  const shown = dead.slice(0, 20);
  const lines = shown.map((entry) =>
    entry.shortcut === undefined
      ? entry.suggestion === undefined
      ? `[spin] \`${entry.cls}\` in ${entry.file} generates no CSS — it is not in the spin vocabulary. Drop it.`
      : `[spin] \`${entry.cls}\` in ${entry.file} generates no CSS — it is not in the spin vocabulary. Did you mean \`${entry.suggestion}\`?`
      : `[spin] \`${entry.shortcut}\` in ${entry.file} expands to \`${entry.cls}\`, which the theme cannot produce. The shortcut would style nothing.`
  );
  if (dead.length > shown.length) {
    lines.push(`…and ${dead.length - shown.length} more.`);
  }
  return lines.join("\n");
}

/** Every class a file means, in the file's own order. */
export function candidatesInFile(path: string, text: string, runtime?: RuntimeSyntax): string[] {
  return taggedCandidatesInFile(path, text, runtime).map((entry) => entry.cls);
}

function taggedCandidatesInFile(
  path: string,
  text: string,
  runtime?: RuntimeSyntax,
): Array<{ cls: string; tag?: string }> {
  if ((path.endsWith(".spin") || path.endsWith(".html")) && runtime !== undefined) {
    try {
      const stripped = runtime.stripStyle(text)
        .replace(/<!--[\s\S]*?-->/g, "")
        .replace(/<script(\s[^>]*)?>[\s\S]*?<\/script>\s*/g, "");
      const ir = runtime.parse(stripped);
      const out: Array<{ cls: string; tag?: string }> = [];
      const walk = (nodes: readonly unknown[]): void => {
        for (const raw of nodes) {
          const node = raw as {
            kind?: string;
            tag?: string;
            attrs?: Array<{ name: string; value: { kind: string; value?: string; expr?: string } }>;
            body?: readonly unknown[];
            children?: readonly unknown[];
          };
          if (node.kind === "for" && Array.isArray(node.body)) {
            walk(node.body);
            continue;
          }
          if (node.kind !== "element" || typeof node.tag !== "string") continue;
          for (const attr of node.attrs ?? []) {
            if (attr.name !== "class" && attr.name !== "className" && attr.name !== "classList" && attr.name !== "variant") {
              continue;
            }
            if (attr.value.kind === "static" && typeof attr.value.value === "string") {
              for (const cls of splitTokens(attr.value.value, runtime)) out.push({ cls, tag: node.tag });
            } else if (typeof attr.value.expr === "string") {
              for (const m of attr.value.expr.matchAll(/"([^"]*)"|'([^']*)'/g)) {
                for (const cls of splitTokens(m[1] ?? m[2] ?? "", runtime)) out.push({ cls, tag: node.tag });
              }
            }
          }
          if (Array.isArray(node.children)) walk(node.children);
        }
      };
      walk(ir.nodes);
      return out;
    } catch {
      // Not a component: fall through to the text scan below.
    }
  }
  const out: Array<{ cls: string; tag?: string }> = [];
  const prose = text.replace(/`[^`\n]*<[^`\n]*`/g, (m) => " ".repeat(m.length));
  const tagBefore = (idx: number): string | undefined => {
    const open = prose.lastIndexOf("<", idx);
    if (open === -1) return undefined;
    const m = /^<([A-Za-z][A-Za-z0-9-]*)/.exec(prose.slice(open));
    return m?.[1];
  };
  for (const match of prose.matchAll(CLASS_ATTRIBUTE)) {
    const idx = match.index ?? 0;
    const before = idx === 0 ? "" : prose[idx - 1] ?? "";
    if (before === '"' || before === "'" || before === "`") continue;
    const tag = tagBefore(idx);
    const quoted = match[1] ?? match[2];
    const list = quoted !== undefined ? quoted : staticText(match[3] ?? "");
    for (const cls of splitTokens(list, runtime)) out.push({ cls, tag });
  }
  for (
    const match of text.matchAll(
      /(?:class|className)\s*=\s*\{\s*\[([\s\S]*?)\]\s*\}/g,
    )
  ) {
    const tag = tagBefore(match.index ?? 0);
    for (const literal of (match[1] ?? "").matchAll(/"([^"]*)"|'([^']*)'/g)) {
      for (const cls of splitTokens(literal[1] ?? literal[2] ?? "", runtime)) out.push({ cls, tag });
    }
  }
  for (const match of text.matchAll(/<([a-z][a-z0-9-]*)[^>]*\svariant\s*=\s*"([^"]*)"/g)) {
    const tag = match[1];
    for (const cls of splitTokens(match[2] ?? "", runtime)) out.push({ cls, tag });
  }
  return out;
}

/** The classes a file's markup declares (see `candidatesInFile`). */
const CLASS_ATTRIBUTE =
  /(?:class|className)\s*=\s*\{?\s*(?:"([^"]*)"|'([^']*)'|`([^`]*)`)/g;

/** A template literal apart from its expressions. */
function staticText(text: string): string {
  // Depth-aware holes, kept silent: `${…}` nests (a ternary choosing
  // between two templates), and a flat split would leak identifiers
  // like `props.running` out as phantom classes. String literals
  // inside a hole are NOT extracted — a comparand (`x === "disabled"`)
  // is indistinguishable from a worn arm (`c ? "p-4" : "p-2"`) without
  // parsing the expression, and guessing punishes honest code. Holes
  // are code; computed names stay silent by the documented boundary.
  let out = "";
  let i = 0;
  while (i < text.length) {
    const hole = text.indexOf("${", i);
    if (hole === -1) {
      out += text.slice(i);
      break;
    }
    out += text.slice(i, hole);
    let depth = 1;
    let j = hole + 2;
    while (j < text.length && depth > 0) {
      if (text[j] === "{") depth++;
      else if (text[j] === "}") depth--;
      j++;
    }
    out += " ";
    i = j;
  }
  return out;
}

