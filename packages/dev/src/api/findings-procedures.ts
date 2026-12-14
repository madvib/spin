/**
 * The findings procedures: lint a project's source, apply one finding's fix.
 * Wire only — the rules and the filesystem belong to `@spinjs/diagnostics`.
 */

import { oc } from "@orpc/contract";
import { implement } from "@orpc/server";
import * as v from "valibot";
import {
  applyFix,
  type FindingsReport,
  lintSource,
} from "@spinjs/diagnostics";
import { rootFor } from "@spinjs/server/procedures";

/** A project a call is about; `root` defaults to the daemon's project. */
const ProjectInput = v.object({
  root: v.optional(v.string()),
});

/** One finding, as a reader reads it. */
const ProjectFinding = v.object({
  /** The file, as the project spells it. */
  file: v.string(),
  /** The line, counted from one. */
  line: v.number(),
  /** The column, counted from one. */
  column: v.number(),
  /** The rule's name, as a configuration writes it. */
  ruleId: v.string(),
  /** The sentence the rule said it in. */
  message: v.string(),
  /** What to do about it, in the rule's own words. */
  remedy: v.nullable(v.string()),
  /** How bad it is: the rule's own stance. */
  severity: v.picklist(["error", "warning"]),
  /** Whether the rule's edit can be applied mechanically. */
  fixable: v.boolean(),
});

/** The findings one rule has. */
const RuleGroup = v.object({
  /** The rule's name, as a configuration writes it. */
  ruleId: v.string(),
  /** What the rule says about itself. */
  title: v.string(),
  /** The findings, in the order the files were read. */
  findings: v.array(ProjectFinding),
});

/** What the lints say about a project's source. */
const FindingsReport = v.object({
  /** The findings, grouped by the rule that said them. */
  groups: v.array(RuleGroup),
  /** The files the lint could not read, or could not parse. */
  unreadable: v.array(v.string()),
  /** How many files the lint read. */
  files: v.number(),
});

/** Which finding a fix is about. */
const FixInput = v.object({
  /** The file, as the project spells it. */
  file: v.string(),
  /** The rule's name, as a configuration writes it. */
  ruleId: v.string(),
  /** The line the finding was on. */
  line: v.number(),
  /** The column the finding was on. */
  column: v.number(),
  root: v.optional(v.string()),
});

/** What a fix did. */
const FixOutput = v.object({
  /** Whether the file changed. */
  applied: v.boolean(),
  /** Why it did not, when it did not. */
  error: v.nullable(v.string()),
  /** The file the fix landed in, as the project spells it. */
  file: v.nullable(v.string()),
  /** The file's text after the fix. */
  text: v.nullable(v.string()),
});

export const findingsContract = oc.tag("findings").router({
  findings: {
    list: oc
      .input(ProjectInput)
      .output(FindingsReport)
      .route({
        method: "GET",
        path: "/findings/list",
        summary: "What the lints say about the project's own source",
      }),
    fix: oc
      .input(FixInput)
      .output(FixOutput)
      .route({
        method: "POST",
        path: "/findings/fix",
        summary: "Apply one finding's edit to the file it is in",
      }),
  },
});

const os = implement(findingsContract);

/** The report with fresh lists, in the shape the contract declares. */
function reportOf(report: FindingsReport) {
  return {
    groups: report.groups.map((group) => ({
      ruleId: group.ruleId,
      title: group.title,
      findings: group.findings.map((finding) => ({ ...finding })),
    })),
    unreadable: [...report.unreadable],
    files: report.files,
  };
}

export const findingsRouter = os.router({
  findings: {
    list: os.findings.list.handler(async ({ input }) =>
      reportOf(await lintSource(rootFor(input)))
    ),
    fix: os.findings.fix.handler(async ({ input }) => {
      try {
        return await applyFix(rootFor(input), input.file, {
          ruleId: input.ruleId,
          line: input.line,
          column: input.column,
        });
      } catch (err) {
        return {
          applied: false,
          error: err instanceof Error ? err.message : String(err),
          file: null,
          text: null,
        };
      }
    }),
  },
});
