/**
 * Daemon RPC procedures for local annotation issues (`.spin/issues.json`).
 */

import { oc } from "@orpc/contract";
import * as v from "valibot";
import { implement } from "@orpc/server";
import {
  CreateIssueInputSchema,
  IssueRecordSchema,
  createIssue,
  readIssues,
  removeIssue,
  reopenIssue,
  resolveIssue,
} from "../project/index.ts";
import { rootFor } from "./project-procedures.ts";

const RootInput = v.object({ root: v.optional(v.string()) });
const IssueIdInput = v.object({ root: v.optional(v.string()), id: v.string() });

export const issuesContract = oc.tag("issues").router({
  issues: {
    list: oc
      .input(RootInput)
      .output(v.object({ issues: v.array(IssueRecordSchema) })),
    create: oc
      .input(
        v.object({
          root: v.optional(v.string()),
          ...CreateIssueInputSchema.entries,
        }),
      )
      .output(v.object({ issue: IssueRecordSchema })),
    resolve: oc
      .input(IssueIdInput)
      .output(v.object({ issue: v.nullable(IssueRecordSchema) })),
    reopen: oc
      .input(IssueIdInput)
      .output(v.object({ issue: v.nullable(IssueRecordSchema) })),
    remove: oc
      .input(IssueIdInput)
      .output(v.object({ removed: v.boolean() })),
  },
});

const os = implement(issuesContract);

export const issuesRouter = os.router({
  issues: {
    list: os.issues.list.handler(({ input }) => ({
      issues: readIssues(rootFor(input)),
    })),
    create: os.issues.create.handler(({ input }) => ({
      issue: createIssue(rootFor(input), {
        title: input.title,
        route: input.route,
        annotations: input.annotations,
      }),
    })),
    resolve: os.issues.resolve.handler(({ input }) => ({
      issue: resolveIssue(rootFor(input), input.id),
    })),
    reopen: os.issues.reopen.handler(({ input }) => ({
      issue: reopenIssue(rootFor(input), input.id),
    })),
    remove: os.issues.remove.handler(({ input }) => ({
      removed: removeIssue(rootFor(input), input.id),
    })),
  },
});
