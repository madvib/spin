/**
 * The project's findings, over RPC.
 *
 * The studio holds no logic: the lints are the diagnostics' own, the files
 * are the project's own, and the corpus's two facts are the corpus's own.
 * What the studio does is ask and show — so this file is the calls and the
 * shapes the answers come back in, and nothing else.
 *
 * Every call goes to the daemon: the browser never reads a file and never
 * writes one. A fix is applied by the service that owns the project's files,
 * and the answer says whether the file changed.
 */

import { spinClient } from "./client.ts";

/** One finding, as the daemon carries it. */
export interface Finding {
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

/** The findings one rule has. */
export interface RuleGroup {
  /** The rule's name, as a configuration writes it. */
  readonly ruleId: string;
  /** What the rule says about itself. */
  readonly title: string;
  /** The findings, in the order the files were read. */
  readonly findings: readonly Finding[];
}

/** What the lints say about the project's source. */
export interface FindingsReport {
  /** The findings, grouped by the rule that said them. */
  readonly groups: readonly RuleGroup[];
  /** The files the lint could not read, or could not parse. */
  readonly unreadable: readonly string[];
  /** How many files the lint read. */
  readonly files: number;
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

/** What the lints say about the project's own source. */
export async function loadFindings(): Promise<FindingsReport> {
  const listed = await (await spinClient()).findings.list({});
  return listed as FindingsReport;
}

/**
 * Applies one finding's edit to the file it is in.
 *
 * The finding is named by where it is and which rule said it: the offsets
 * an edit carries are true only of the text as it stands, and the daemon
 * looks the finding up again before it writes anything.
 */
export async function fixFinding(finding: Finding): Promise<FixOutcome> {
  const fixed = await (await spinClient()).findings.fix({
    file: finding.file,
    ruleId: finding.ruleId,
    line: finding.line,
    column: finding.column,
  });
  return fixed as FixOutcome;
}
