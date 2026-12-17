/**
 * Local annotation issues store; `.spin/` is gitignored runtime state, so
 * `spin/` stays committed design truth.
 */

import { mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import * as v from "valibot";

export const ISSUES_REL_PATH = ".spin/issues.json";

const MAX_TITLE_LENGTH = 72;

export const IssueStatusSchema = v.picklist(["open", "resolved"]);
export type IssueStatus = v.InferOutput<typeof IssueStatusSchema>;

export const IssueBoundingBoxSchema = v.object({
  x: v.number(),
  y: v.number(),
  width: v.number(),
  height: v.number(),
});

const IssueEvidenceSchema = v.object({
  path: v.pipe(v.string(), v.regex(/^\.spin\/evidence\/[a-z0-9_-]+\.png$/)),
  mediaType: v.literal("image/png"),
  width: v.number(),
  height: v.number(),
  bytes: v.number(),
});
export type IssueEvidence = v.InferOutput<typeof IssueEvidenceSchema>;

export const IssueAnnotationSchema = v.object({
  selector: v.string(),
  boundingBox: IssueBoundingBoxSchema,
  route: v.string(),
  tag: v.string(),
  classes: v.optional(v.string()),
  component: v.optional(v.string()),
  comment: v.string(),
  state: v.optional(v.string()),
  viewport: v.optional(v.object({ width: v.number(), height: v.number() })),
  brand: v.optional(v.string()),
  mode: v.optional(v.string()),
  evidence: v.optional(IssueEvidenceSchema),
});
export type IssueAnnotation = v.InferOutput<typeof IssueAnnotationSchema>;

export const IssueRecordSchema = v.object({
  id: v.string(),
  title: v.string(),
  status: IssueStatusSchema,
  route: v.string(),
  createdAt: v.string(),
  updatedAt: v.string(),
  annotations: v.array(IssueAnnotationSchema),
});
export type IssueRecord = v.InferOutput<typeof IssueRecordSchema>;

export const CreateIssueInputSchema = v.object({
  title: v.optional(v.string()),
  route: v.string(),
  annotations: v.pipe(v.array(v.omit(IssueAnnotationSchema, ["evidence"])), v.minLength(1)),
});
export type CreateIssueInput = v.InferOutput<typeof CreateIssueInputSchema>;

const IssuesFileSchema = v.object({
  issues: v.array(IssueRecordSchema),
});

function issuesPath(root: string): string {
  return join(root, ISSUES_REL_PATH);
}

let writeCounter = 0;

/** Invariant: a failed write never truncates the file it replaces. */
function writeIssues(root: string, issues: readonly IssueRecord[]): void {
  const path = issuesPath(root);
  mkdirSync(dirname(path), { recursive: true });
  const tmp = `${path}.spin-tmp-${process.pid}-${++writeCounter}`;
  try {
    writeFileSync(tmp, JSON.stringify({ issues }, null, 2) + "\n", "utf8");
    renameSync(tmp, path);
  } catch (error) {
    rmSync(tmp, { force: true });
    throw error;
  }
}

export function readIssues(root: string): IssueRecord[] {
  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(issuesPath(root), "utf8")) as unknown;
  } catch {
    return [];
  }
  const parsed = v.safeParse(IssuesFileSchema, raw);
  return parsed.success ? [...parsed.output.issues] : [];
}

export function createIssue(
  root: string,
  input: CreateIssueInput,
  evidence?: IssueEvidence,
): IssueRecord {
  const checked = v.parse(CreateIssueInputSchema, input);
  const now = new Date().toISOString();
  const firstComment = checked.annotations[0]?.comment.trim() || "UI annotation";
  const title = checked.title?.trim() || firstComment.slice(0, MAX_TITLE_LENGTH);
  const id = `iss_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const record: IssueRecord = {
    id,
    title,
    status: "open",
    route: checked.route,
    createdAt: now,
    updatedAt: now,
    annotations: evidence
      ? [
          { ...checked.annotations[0]!, evidence: v.parse(IssueEvidenceSchema, evidence) },
          ...checked.annotations.slice(1),
        ]
      : checked.annotations,
  };
  const issues = readIssues(root);
  issues.unshift(record);
  writeIssues(root, issues);
  return record;
}

function setIssueStatus(root: string, id: string, status: IssueStatus): IssueRecord | null {
  const issues = readIssues(root);
  const idx = issues.findIndex((item) => item.id === id);
  const current = idx === -1 ? undefined : issues[idx];
  if (current === undefined) return null;
  const updated: IssueRecord = {
    ...current,
    status,
    updatedAt: new Date().toISOString(),
  };
  issues[idx] = updated;
  writeIssues(root, issues);
  return updated;
}

export function resolveIssue(root: string, id: string): IssueRecord | null {
  return setIssueStatus(root, id, "resolved");
}

export function reopenIssue(root: string, id: string): IssueRecord | null {
  return setIssueStatus(root, id, "open");
}

export function removeIssue(root: string, id: string): boolean {
  const issues = readIssues(root);
  const index = issues.findIndex((item) => item.id === id);
  if (index < 0) return false;
  const [removed] = issues.splice(index, 1);
  writeIssues(root, issues);
  for (const { evidence } of removed!.annotations) {
    if (evidence) rmSync(join(root, evidence.path), { force: true });
  }
  return true;
}
