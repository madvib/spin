/**
 * The features: diagnostics, hover, completion, and quick fixes over the
 * same core.
 *
 * The server delivers diagnostics; it never invents them. The findings
 * come from the lint service over staged text — the staged path exists
 * for exactly this — so what an editor shows and what the linter prints
 * are two readings of one decision. Hover reads the preset's own rules
 * through the surfaces the lint reads, and the unknown-class suggestion
 * rides the build error's edit distance. Completion names the project
 * vocabulary the closed-vocabulary rule enforces; a quick fix is the
 * finding's own edit, in the shape the editor applies.
 */

import {
  type Diagnostic,
  type EngineAnswers,
  factsForFile,
  fallbackAnswers,
  isFileInScope,
  lintFiles,
  lintTree,
  parseFile,
  projectUtilitiesPolicy,
  resolveFileZone,
  rootOf,
  RULE_NAMES,
  zoneDenies,
  zoneKindOf,
  zoneVocabularyFromFacts,
  styleBagSitesOf,
} from "@spinjs/diagnostics";
import { DEFAULT_SEMANTIC_OPTIONS } from "@spinjs/diagnostics";
import { nearestSuggestion, suggestFor } from "@spinjs/build";
/* ------------------------------------------------------------ the document -- */

/** A document, as the editor holds it. */
export interface OpenDocument {
  /** The version the editor last named. */
  readonly version: number;
  /** The language the editor claimed. */
  readonly languageId: string;
  /** The text, as it reads on screen. */
  readonly text: string;
}

/** Whether the server reads a document's classes at all. */
export function readableLanguage(languageId: string): boolean {
  return languageId === "javascript" ||
    languageId === "javascriptreact" ||
    languageId === "typescript" ||
    languageId === "typescriptreact" ||
    languageId === "html" ||
    languageId === "css" ||
    languageId === "spin" ||
    languageId === "vue" ||
    languageId === "svelte" ||
    languageId === "astro";
}

/* ---------------------------------------------------------- the diagnostics -- */

/**
 * A finding, in the shape an editor draws.
 *
 * The severity is the finding's own: an error stays an error, a warning
 * stays a warning — the committed judgment travels untouched.
 */
export interface LspDiagnostic {
  readonly range: {
    readonly start: { readonly line: number; readonly character: number };
    readonly end: { readonly line: number; readonly character: number };
  };
  readonly severity: 1 | 2;
  readonly code: string;
  readonly source: "spin";
  readonly message: string;
}

/** A diagnostic over staged text — the same findings the CLI prints. */
export async function diagnosticsFor(
  uri: string,
  document: OpenDocument,
  answers: EngineAnswers = fallbackAnswers(),
): Promise<LspDiagnostic[]> {
  const path = filePathOf(uri);
  if (!isFileInScope(path)) return [];
  const report = await lintFiles(
    [path],
    { kind: "staged", documents: [{ path, text: document.text }] },
    { answers },
  );
  return report.findings.map(toLsp);
}

/** One service finding, in the shape an editor draws. */
function toLsp(finding: Diagnostic): LspDiagnostic {
  // The positions the service reports count from one; LSP counts from
  // zero. The end reaches past the rule's name so the underline has a
  // body — the span is a drawing aid, and only the start is exact.
  return {
    range: {
      start: { line: Math.max(0, finding.line - 1), character: Math.max(0, finding.column - 1) },
      end: {
        line: Math.max(0, finding.line - 1),
        character: Math.max(0, finding.column - 1 + finding.ruleId.length),
      },
    },
    severity: finding.severity === "warning" ? 2 : 1,
    code: finding.ruleId,
    source: "spin",
    message: finding.remedy === undefined
      ? finding.message
      : `${finding.message} ${finding.remedy}`,
  };
}

/* ------------------------------------------------------------------ the word -- */

/** The class under the cursor, and the classes the line carries. */
export function wordAt(
  text: string,
  line: number,
  character: number,
): { readonly word: string; readonly classes: readonly string[] } | undefined {
  const lines = text.split("\n");
  const row = lines[line];
  if (row === undefined) return undefined;
  const site = classSiteAt(text, line, character);
  if (site === undefined) return undefined;
  let cursor = 0;
  for (let i = 0; i < line; i++) cursor += (lines[i]?.length ?? 0) + 1;
  const word = wordAround(site.text, cursor + character - site.start);
  if (word === undefined) return undefined;
  return { word, classes: site.text.split(/\s+/).filter(Boolean) };
}

/** The word the offset sits in, expanded to its spaces. */
function wordAround(
  text: string,
  offset: number,
): string | undefined {
  let from = offset;
  while (from > 0) {
    const before = text[from - 1];
    if (before === undefined || /\s/.test(before)) break;
    from -= 1;
  }
  let to = offset;
  while (to < text.length) {
    const after = text[to];
    if (after === undefined || /\s/.test(after)) break;
    to += 1;
  }
  const word = text.slice(from, to).trim();
  return word === "" ? undefined : word;
}

/** The class-list text the cursor sits inside, if it sits in one. */
function attributeAt(
  row: string,
  character: number,
): { readonly text: string; readonly start: number } | undefined {
  // A class attribute's value: `class="…"` or `className="…"` (bare or
  // wrapped in braces), in any of the three quotes, plus the framework
  // spellings that carry the same list (`classList`, `:class`,
  // `v-bind:class`). The braces repeat for the object form (`{{ "…": … }}`),
  // and the search walks backwards to the nearest opener before the cursor
  // and forwards to its closer.
  const pattern = /(?:class|className|classList|:class|v-bind:class)\s*=\s*\{*\s*["'`]/g;
  let open: { readonly text: string; readonly start: number } | undefined;
  for (let match = pattern.exec(row); match !== null; match = pattern.exec(row)) {
    const raw = match[0];
    const quote = raw[raw.length - 1];
    if (quote === undefined) continue;
    const start = match.index + raw.length;
    if (start > character) break;
    const end = row.indexOf(quote, start);
    if (end < 0 || end < character) continue;
    open = { text: row.slice(start, end), start };
  }
  return open;
}

/** The class list under the cursor: an attribute or a style bag entry. */
function classSiteAt(
  text: string,
  line: number,
  character: number,
): { readonly text: string; readonly start: number } | undefined {
  const lines = text.split("\n");
  const row = lines[line];
  if (row === undefined) return undefined;
  let rowStart = 0;
  for (let i = 0; i < line; i++) rowStart += (lines[i]?.length ?? 0) + 1;
  const attribute = attributeAt(row, character);
  if (attribute !== undefined) {
    return { text: attribute.text, start: attribute.start + rowStart };
  }
  const offset = rowStart + character;
  const site = styleBagSitesOf("", text).find((entry) =>
    offset >= entry.range[0] && offset <= entry.range[1]
  );
  return site === undefined
    ? undefined
    : { text: text.slice(site.range[0], site.range[1]), start: site.range[0] };
}

/* ------------------------------------------------------------------- the hover -- */

/**
 * The CSS a class sets, for the hover under the cursor.
 *
 * A known class shows what the theme puts behind it. An unknown class
 * says so and names the nearest class the theme can produce — the same
 * suggestion the build error offers, because both read one vocabulary.
 */
export function hoverAt(
  uri: string,
  text: string,
  line: number,
  character: number,
  answers: EngineAnswers = fallbackAnswers(),
): { readonly contents: { readonly kind: string; readonly value: string } } | undefined {
  const path = filePathOf(uri);
  if (!isFileInScope(path)) return undefined;
  if (inCssContext(path, text, line, character)) {
    const varName = cssVarAt(text, line, character);
    if (varName !== undefined) {
      if (answers.cssVars.has(varName)) {
        return {
          contents: {
            kind: "markdown",
            value: `**\`${varName}\`** — declared by the active theme.`,
          },
        };
      }
      if (answers.optionalCssVars.has(varName)) {
        return {
          contents: {
            kind: "markdown",
            value: `**\`${varName}\`** — optional Spin theme variable (omitted in the active theme; provide a fallback).`,
          },
        };
      }
      return {
        contents: {
          kind: "markdown",
          value: `**\`${varName}\`** — unknown custom property (not declared by the active theme).`,
        },
      };
    }
  }
  const found = wordAt(text, line, character);
  if (found === undefined) return undefined;
  const facts = factsForFile(path, answers);
  if (!facts.readable) return undefined;
  const declarations = facts.surfaces.utility(found.word);
  if (declarations.size > 0) {
    const body = [...declarations].map(([property, value]) => `  ${property}: ${value};`).join("\n");
    const root = rootOf(path);
    const policy = projectUtilitiesPolicy(root);
    const zoned = policy !== "*" &&
      resolveFileZone(root, path) === "host" &&
      zoneDenies(policy, zoneKindOf(found.word, zoneVocabularyFromFacts(facts)));
    return {
      contents: {
        kind: "markdown",
        value: `**\`${found.word}\`**\n\n\`\`\`css\n.${found.word} {\n${body}\n}\n\`\`\`` +
          (zoned
            ? `\n\nPaints in a host template — move visual styling into a \`.spin\` component or \`spin/primitives/\`.`
            : ""),
      },
    };
  }
  const suggestion = suggestFor(
    found.word,
    facts.prefixes,
    new Set([...facts.utilities, ...facts.variants]),
  );
  const offer = suggestion === undefined ? "Drop it." : `Did you mean \`${suggestion}\`?`;
  return {
    contents: {
      kind: "markdown",
      value: `**\`${found.word}\`** is not in the spin vocabulary and generates no CSS. ${offer}`,
    },
  };
}

/* -------------------------------------------------------------- the completion -- */

/** One completion: what to insert, and what it sets. */
export interface LspCompletion {
  readonly label: string;
  readonly detail?: string;
  readonly insertText: string;
}

/**
 * The project vocabulary at the cursor in a class attribute.
 *
 * The list is the vocabulary the closed-vocabulary rule enforces —
 * utilities, primitive variants, and the project's own shortcuts — so
 * completing from it can never complete to a class the lint flags.
 * The filter is what the author typed BEFORE the cursor: an empty
 * start offers the vocabulary, and each letter narrows it. Ranked by
 * use in the file: the classes the file already spends come first,
 * because the next class usually reads like the last one.
 */
export function completionsAt(
  uri: string,
  text: string,
  line: number,
  character: number,
  answers: EngineAnswers = fallbackAnswers(),
): LspCompletion[] {
  const path = filePathOf(uri);
  if (!isFileInScope(path)) return [];
  const row = text.split("\n")[line];
  if (row === undefined) return [];
  if (inCssContext(path, text, line, character)) {
    const before = row.slice(0, character);
    const varMatch = /var\(\s*(--[a-zA-Z0-9-_]*)$/.exec(before);
    if (varMatch !== null) {
      const prefix = varMatch[1] ?? "--";
      return [...answers.cssVars]
        .filter((v) => v.startsWith(prefix))
        .sort()
        .slice(0, 200)
        .map((label) => ({ label, insertText: label }));
    }
    const applyMatch = /@apply\s+([^;]*)$/.exec(before);
    if (applyMatch !== null) {
      const facts = factsForFile(path, answers);
      if (!facts.readable) return [];
      const tail = applyMatch[1] ?? "";
      const space = tail.search(/\S+$/);
      const prefix = space === -1 ? "" : tail.slice(space);
      const shortcutKeys = facts.shortcuts === null ? [] : [...facts.shortcuts.keys()];
      const names = new Set<string>([...facts.utilities, ...facts.variants, ...shortcutKeys]);
      return [...names]
        .filter((name) => name.startsWith(prefix))
        .sort()
        .slice(0, 200)
        .map((label) => {
          const paint = facts.paints.get(label);
          return {
            label,
            ...(paint === undefined ? {} : { detail: paint }),
            insertText: label,
          };
        });
    }
    return [];
  }
  const site = classSiteAt(text, line, character);
  if (site === undefined) return [];
  let rowStart = 0;
  for (let i = 0; i < line; i++) rowStart += (text.split("\n")[i]?.length ?? 0) + 1;
  const attribute = { text: site.text, start: site.start - rowStart };
  const facts = factsForFile(path, answers);
  if (!facts.readable) return [];
  if (facts.shortcuts === null) return [];
  const names = new Set<string>([...facts.utilities, ...facts.variants, ...facts.shortcuts.keys()]);
  const root = rootOf(path);
  const policy = projectUtilitiesPolicy(root);
  if (policy !== "*" && resolveFileZone(root, path) === "host") {
    const vocab = zoneVocabularyFromFacts(facts);
    for (const name of names) {
      if (zoneDenies(policy, zoneKindOf(name, vocab))) names.delete(name);
    }
  }
  const spent = new Set<string>();
  try {
    const run = { rules: RULE_NAMES, semantic: DEFAULT_SEMANTIC_OPTIONS, answers };
    if (!path.endsWith(".html") && !path.endsWith(".spin") && !path.endsWith(".css")) {
      void lintTree(path, parseFile(text, path), run);
    }
    for (const token of text.split(/[^a-zA-Z0-9:_\-./[\]()]+/)) {
      if (names.has(token)) spent.add(token);
    }
  } catch {
    // The completion is a vocabulary list, not a parse result: a file the
    // parser cannot read still completes from the theme.
  }
  // The partial class before the cursor, back to its space: what the
  // author typed is the filter, and nothing after the cursor filters.
  const offset = character - attribute.start;
  let from = offset;
  while (from > 0) {
    const before = attribute.text[from - 1];
    if (before === undefined || /\s/.test(before)) break;
    from -= 1;
  }
  const prefix = attribute.text.slice(from, offset);
  const candidates = [...names].filter((name) => name.startsWith(prefix));
  const used = candidates.filter((name) => spent.has(name)).sort();
  const rest = candidates.filter((name) => !spent.has(name)).sort();
  return [...used, ...rest].slice(0, 200).map((label) => {
    const paint = facts.paints.get(label);
    return {
      label,
      ...(paint === undefined ? {} : { detail: paint }),
      insertText: label,
    };
  });
}

function inCssContext(path: string, _text: string, _line: number, _character: number): boolean {
  return path.endsWith(".css");
}

function cssVarAt(text: string, line: number, character: number): string | undefined {
  const row = text.split("\n")[line];
  if (row === undefined) return undefined;
  let from = character;
  while (from > 0 && /[a-zA-Z0-9-_]/.test(row[from - 1] ?? "")) from--;
  let to = character;
  while (to < row.length && /[a-zA-Z0-9-_]/.test(row[to] ?? "")) to++;
  const token = row.slice(from, to);
  return token.startsWith("--") && token.length > 2 ? token : undefined;
}

/* --------------------------------------------------------------- the actions -- */

/** A quick fix, in the shape an editor applies. */
export interface LspAction {
  readonly title: string;
  readonly kind: "quickfix";
  readonly diagnostics: readonly LspDiagnostic[];
  readonly edit: {
    readonly changes: Record<string, readonly {
      readonly range: {
        readonly start: { readonly line: number; readonly character: number };
        readonly end: { readonly line: number; readonly character: number };
      };
      readonly newText: string;
    }[]>;
  };
}

/**
 * The quick fixes inside a range — the findings' own edits.
 *
 * The range selects the diagnostics: a finding whose start the range
 * covers offers its edit, and a finding without one offers nothing. The
 * edit is not constructed here — the rule that found the thing carries
 * the mechanical way out — so only the coordinates are translated, from
 * the source's own offsets into the editor's lines and characters.
 */
export async function actionsFor(
  uri: string,
  document: OpenDocument,
  range: {
    readonly start: { readonly line: number; readonly character: number };
    readonly end: { readonly line: number; readonly character: number };
  },
  answers: EngineAnswers = fallbackAnswers(),
): Promise<LspAction[]> {
  const path = filePathOf(uri);
  const report = await lintFiles(
    [path],
    { kind: "staged", documents: [{ path, text: document.text }] },
    { answers },
  );
  const out: LspAction[] = [];
  for (const finding of report.findings) {
    if (finding.fix === undefined) continue;
    // A code action answers the cursor, not the file: only a diagnostic
    // under the requested range offers its edit.
    if (!covers(range, finding)) continue;
    const edit = rangeOf(document.text, finding.fix.range);
    if (edit === undefined) continue;
    out.push({
      title: finding.remedy ?? `Fix ${finding.ruleId}`,
      kind: "quickfix",
      diagnostics: [toLsp(finding)],
      edit: {
        changes: {
          [uri]: [{ range: edit, newText: finding.fix.text }],
        },
      },
    });
  }
  return out;
}

/** Whether a request's range covers a finding's own position. */
function covers(
  range: {
    readonly start: { readonly line: number; readonly character: number };
    readonly end: { readonly line: number; readonly character: number };
  },
  finding: Diagnostic,
): boolean {
  const line = finding.line - 1;
  const character = finding.column - 1;
  if (line < range.start.line || line > range.end.line) return false;
  if (line === range.start.line && character < range.start.character) return false;
  if (line === range.end.line && character > range.end.character) return false;
  return true;
}

/** An offset range, in the shape an editor applies. */
function rangeOf(
  text: string,
  range: readonly [number, number],
): {
  readonly start: { readonly line: number; readonly character: number };
  readonly end: { readonly line: number; readonly character: number };
} | undefined {
  const positionOf = (offset: number) => {
    if (offset < 0 || offset > text.length) return undefined;
    let line = 0;
    let character = 0;
    for (let i = 0; i < offset; i++) {
      if (text[i] === "\n") {
        line += 1;
        character = 0;
      } else {
        character += 1;
      }
    }
    return { line, character };
  };
  const start = positionOf(range[0]);
  const end = positionOf(range[1]);
  if (start === undefined || end === undefined) return undefined;
  return { start, end };
}

/** The file a document URI names. */
export function filePathOf(uri: string): string {
  try {
    const url = new URL(uri);
    if (url.protocol === "file:") return decodeURIComponent(url.pathname);
  } catch {
    // Not a URI at all — the path, as given.
  }
  return uri;
}

/** The project vocabulary one name away, for tests. */
export function suggestionFor(uri: string, cls: string, answers: EngineAnswers = fallbackAnswers()): string | undefined {
  const facts = factsForFile(filePathOf(uri), answers);
  return nearestSuggestion(cls, new Set([...facts.utilities, ...facts.variants]));
}
