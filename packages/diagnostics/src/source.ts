/**
 * The project's source: the files the rules read, and the edits that settle
 * what they find.
 *
 * A project is a directory with a claim on it, and its source is the part of
 * it that is written in classes. This module is the operations over that
 * part: the findings the rules have about it, and the edits that settle them.
 *
 * The rules are the diagnostics' own; this module asks them. The files are
 * the project's own; this module asks the project where they are. What
 * leaves here is data: a finding, and the edit that settles it.
 */

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { isAbsolute, join, relative, resolve, sep } from "node:path";
import type { ThemeDocument } from "@spinjs/theme";
import { applyFixes, type Diagnostic } from "./engine.ts";
import { readProjectThemes } from "./project.ts";
import { RULE_NAMES, type RuleName, RULES } from "./rules.ts";
import { DISK, lintFiles, type LintOptions } from "./service.ts";

/* ------------------------------------------------------------- the sources -- */

/** The files the lint reads: markup included, for the classes it carries. */
const SOURCE = /\.(?:tsx?|jsx?|mjs|cjs|vue|svelte|astro|html?|spin)$/;

/**
 * The directories a walk does not go into.
 *
 * `spin` is the project's own directory: the themes in it are DOCUMENTS —
 * the project's vocabulary, not the source that spends it — so the lint has
 * nothing to say about them.
 */
const SKIPPED = new Set([
  ".git",
  ".output",
  ".vite",
  "coverage",
  "dist",
  "node_modules",
  "spin",
]);

/**
 * The project's own source files.
 *
 * The whole project, walked: the source is wherever the author put it, and
 * a project that keeps it in `src/` and a project that keeps it at the root
 * are both projects.
 */
export async function sourceFiles(root: string): Promise<string[]> {
  const out: string[] = [];
  const stack = [resolve(root)];
  while (stack.length > 0) {
    const directory = stack.pop() as string;
    let entries: { name: string; isDirectory(): boolean }[];
    try {
      const { readdir } = await import("node:fs/promises");
      entries = await readdir(directory, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const entry of entries) {
      const child = join(directory, entry.name);
      if (entry.isDirectory()) {
        if (!SKIPPED.has(entry.name)) stack.push(child);
        continue;
      }
      if (SOURCE.test(entry.name)) out.push(child);
    }
  }
  return out.toSorted();
}

/* ------------------------------------------------------------- the findings -- */

/** One finding, as the studio reads it. */
export interface ProjectFinding {
  /** The file, as the project spells it. */
  readonly file: string;
  /** The line, counted from one. */
  readonly line: number;
  /** The column, counted from one. */
  readonly column: number;
  /** The rule's name, as a configuration writes it. */
  readonly ruleId: string;
  /** The sentence the rule said it in. */
  readonly message: string;
  /** What to do about it, in the rule's own words. */
  readonly remedy: string | null;
  /** How bad it is: the rule's own stance. */
  readonly severity: "error" | "warning";
  /** Whether the rule's edit can be applied mechanically. */
  readonly fixable: boolean;
}

/**
 * The findings one rule has.
 *
 * A group is one rule's findings, and the rule is what groups them: the
 * same rule firing in five files is one problem with five instances, and
 * the way out of it is one kind of edit. Grouping by file instead would
 * answer "where is the mess", which is the second question; the first is
 * "what is wrong".
 */
export interface RuleGroup {
  /** The rule's name, as a configuration writes it. */
  readonly ruleId: string;
  /** What the rule says about itself. */
  readonly title: string;
  /** The findings, in the order the files were read. */
  readonly findings: readonly ProjectFinding[];
}

/** What the lints say about a project's source. */
export interface FindingsReport {
  /** The findings, grouped by the rule that said them. */
  readonly groups: readonly RuleGroup[];
  /** The files the lint could not read, or could not parse. */
  readonly unreadable: readonly string[];
  /** How many files the lint read. */
  readonly files: number;
}

/**
 * The lints over a project's own source.
 *
 * The findings carry the rule's own message and the rule's own remedy, and
 * the file they are in is the project's own spelling of it — a path a
 * developer reads does not carry the machine's filesystem layout.
 */
export async function lintSource(
  root: string,
  options: LintOptions = {},
): Promise<FindingsReport> {
  const files = await sourceFiles(root);
  const report = await lintFiles(files, DISK, options);
  const findings = report.findings.map((finding) =>
    projectFinding(finding, root)
  );
  return {
    groups: groupsOf(findings),
    unreadable: report.unreadable.map((file) => relative(root, file)),
    files: files.length,
  };
}

/** One finding, as the project spells it. */
function projectFinding(finding: Diagnostic, root: string): ProjectFinding {
  return {
    file: relative(root, finding.file),
    line: finding.line,
    column: finding.column,
    ruleId: finding.ruleId,
    message: finding.message,
    remedy: finding.remedy ?? null,
    severity: finding.severity,
    fixable: finding.fix !== undefined,
  };
}

/**
 * The findings, grouped by the rule that said them.
 *
 * The rules' own order breaks a tie: the biggest group first, and the
 * rules as the plugin declares them after that.
 */
function groupsOf(findings: readonly ProjectFinding[]): RuleGroup[] {
  const byRule = new Map<string, ProjectFinding[]>();
  for (const finding of findings) {
    const list = byRule.get(finding.ruleId) ?? [];
    list.push(finding);
    byRule.set(finding.ruleId, list);
  }
  const groups: RuleGroup[] = [];
  for (const [ruleId, list] of byRule) {
    groups.push({
      ruleId,
      title: titleOf(ruleId),
      findings: list,
    });
  }
  return groups.toSorted((a, b) =>
    b.findings.length - a.findings.length ||
    orderOfRule(a.ruleId) - orderOfRule(b.ruleId)
  );
}

/**
 * What the rule says about itself.
 *
 * The rule's own description: the group is the rule, and the rule's words
 * are what it says it is for.
 */
function titleOf(ruleId: string): string {
  const name = ruleId.slice("spin/".length) as RuleName;
  const rule = RULES[name];
  if (rule === undefined) return ruleId;
  return rule.meta.docs.description;
}

/** Where a rule sits in the plugin's own order. */
function orderOfRule(ruleId: string): number {
  const at = RULE_NAMES.indexOf(ruleId.slice("spin/".length) as never);
  return at === -1 ? RULE_NAMES.length : at;
}

/* ----------------------------------------------------------------- the fix -- */

/** Which finding a fix is about. */
export interface FixIdentity {
  /** The rule's name, as a configuration writes it. */
  readonly ruleId: string;
  /** The line the finding was on. */
  readonly line: number;
  /** The column the finding was on. */
  readonly column: number;
}

/** What a fix did. */
export interface FixOutcome {
  /** Whether the file changed. */
  readonly applied: boolean;
  /** Why it did not, when it did not. */
  readonly error: string | null;
  /** The file the fix landed in, as the project spells it. */
  readonly file: string | null;
  /** The file's text after the fix. */
  readonly text: string | null;
}

/**
 * Applies one finding's edit to the file it is in.
 *
 * The finding is looked up again before the edit is applied: a fix is
 * decided against the text as it stands, and the text may have moved since
 * the finding was reported. So the file is read, the rules are run over it
 * again, and the edit that settles THIS finding is the one that lands.
 *
 * A finding the rule cannot fix by hand says so, and nothing is written:
 * the author decides what the class should have been.
 */
export async function applyFix(
  root: string,
  file: string,
  identity: FixIdentity,
): Promise<FixOutcome> {
  const path = inside(root, file);
  if (path === undefined) {
    return {
      applied: false,
      error: `"${file}" is not in the project.`,
      file: null,
      text: null,
    };
  }
  let code: string;
  try {
    code = readFileSync(path, "utf8");
  } catch {
    return {
      applied: false,
      error: `Could not read "${file}".`,
      file: null,
      text: null,
    };
  }
  const found = (await lintFiles([path], DISK, {})).findings.find((finding) =>
    finding.ruleId === identity.ruleId && finding.line === identity.line &&
    finding.column === identity.column
  );
  if (found === undefined) {
    return {
      applied: false,
      error: `That finding is not in "${file}" any more.`,
      file: null,
      text: null,
    };
  }
  if (found.fix === undefined) {
    return {
      applied: false,
      error: "This finding has no mechanical fix.",
      file: null,
      text: null,
    };
  }
  const patched = applyFixes(code, [found.fix]).code;
  try {
    writeFileSync(path, patched, "utf8");
  } catch (error) {
    return {
      applied: false,
      error: error instanceof Error ? error.message : String(error),
      file: null,
      text: null,
    };
  }
  return {
    applied: true,
    error: null,
    file: relative(root, path),
    text: patched,
  };
}


/* ------------------------------------------------------------------ inside -- */

/**
 * The path a project's file is at, when it is one of the project's own.
 *
 * A file outside the project is refused: the procedures write to disk, and
 * a path that climbs out of the project is not the project's to write.
 */
function inside(root: string, file: string): string | undefined {
  const base = resolve(root);
  const path = isAbsolute(file) ? resolve(file) : resolve(base, file);
  const rel = relative(base, path);
  if (rel === "" || rel.startsWith(".." + sep) || rel === "..") {
    return undefined;
  }
  return path;
}
