import { randomUUID } from "node:crypto";
import { mkdirSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import * as v from "valibot";
import { createIssue, IssueAnnotationSchema, type IssueEvidence } from "./issues.ts";

export const WORKBENCH_ISSUE_PATH = "/__spin/workbench/issue";
export const WORKBENCH_ISSUE_LIMIT = 8 * 1024 * 1024;
export const WORKBENCH_IMAGE_LIMIT = 4 * 1024 * 1024;

const dimension = v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(8192));
const submission = v.object({
  route: v.pipe(v.string(), v.startsWith("/"), v.maxLength(4096)),
  annotation: v.object({
    ...v.omit(IssueAnnotationSchema, ["evidence"]).entries,
    comment: v.pipe(v.string(), v.trim(), v.minLength(1), v.maxLength(4096)),
    selector: v.pipe(v.string(), v.maxLength(4096)),
  }),
  screenshot: v.optional(
    v.object({
      mediaType: v.literal("image/png"),
      data: v.string(),
      width: dimension,
      height: dimension,
    }),
  ),
});
const png = Buffer.from("89504e470d0a1a0a0000000d49484452", "hex");
const fail = (status: number, error: string) => Response.json({ error }, { status });

async function readBody(request: Request) {
  const reader = request.body?.getReader();
  if (!reader) return;
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > WORKBENCH_ISSUE_LIMIT) {
      await reader.cancel();
      return;
    }
    chunks.push(value);
  }
  return chunks.length === 1 ? chunks[0] : Buffer.concat(chunks, size);
}

export async function workbenchIssue(
  root: string,
  request: Request,
  expectedPath = WORKBENCH_ISSUE_PATH,
): Promise<Response> {
  const url = new URL(request.url);
  if (url.pathname !== expectedPath) return fail(404, "Not found.");
  if (request.method !== "POST") return fail(405, "Use POST.");
  if (
    !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) ||
    request.headers.get("origin") !== url.origin
  )
    return fail(403, "Send the note from this Studio session.");
  if (
    request.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase() !== "application/json"
  )
    return fail(415, "Send the issue as JSON.");
  if (!request.body) return fail(400, "Missing note.");
  const body = await readBody(request);
  if (!body) return fail(413, "The issue is too large.");
  let raw: unknown;
  try {
    raw = JSON.parse(new TextDecoder().decode(body));
  } catch {
    return fail(400, "Invalid JSON.");
  }
  const parsed = v.safeParse(submission, raw);
  if (!parsed.success) return fail(400, "Check the note and screenshot before sending.");
  const { annotation, screenshot } = parsed.output;
  const location = new URL(url.origin + parsed.output.route);
  const tag = location.searchParams.get("tag");
  const route =
    location.pathname === "/__spin/preview/" && tag && /^[a-z][a-z0-9._-]*-[a-z0-9._-]+$/.test(tag)
      ? `${location.pathname}?tag=${tag}`
      : location.pathname;
  let evidence: IssueEvidence | undefined;
  if (screenshot) {
    const { width, height, data, mediaType } = screenshot;
    if (width * height > 16_000_000 || data.length > 4 * Math.ceil(WORKBENCH_IMAGE_LIMIT / 3))
      return fail(413, "The screenshot is too large.");
    if (data.length % 4 !== 0 || !/^[A-Za-z0-9+/]+={0,2}$/.test(data))
      return fail(400, "Invalid image data.");
    const bytes = Buffer.from(data, "base64");
    if (bytes.length > WORKBENCH_IMAGE_LIMIT) return fail(413, "The screenshot is too large.");
    if (bytes.length < 33 || !bytes.subarray(0, png.length).equals(png))
      return fail(415, "Expected a PNG screenshot.");
    if (bytes.readUInt32BE(16) !== width || bytes.readUInt32BE(20) !== height)
      return fail(400, "Incorrect image dimensions.");
    const path = `.spin/evidence/${randomUUID()}.png`;
    const absolute = join(root, path);
    try {
      const directory = dirname(absolute);
      mkdirSync(directory, { recursive: true });
      if (realpathSync(directory) !== join(realpathSync(root), ".spin", "evidence"))
        return fail(403, "Evidence must stay in the project.");
      writeFileSync(absolute, bytes, { mode: 0o600, flag: "wx" });
    } catch {
      return fail(500, "The screenshot could not be saved.");
    }
    evidence = { path, mediaType, width, height, bytes: bytes.length };
  }
  try {
    const issue = createIssue(root, { route, annotations: [{ ...annotation, route }] }, evidence);
    return Response.json({ issue }, { status: 201, headers: { "cache-control": "no-store" } });
  } catch {
    if (evidence) rmSync(join(root, evidence.path), { force: true });
    return fail(500, "The issue could not be saved.");
  }
}
