import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { afterEach, beforeEach, describe, it } from "node:test";
import { readIssues, removeIssue } from "./issues.ts";
import {
  WORKBENCH_IMAGE_LIMIT,
  WORKBENCH_ISSUE_LIMIT,
  WORKBENCH_ISSUE_PATH,
  workbenchIssue,
} from "./workbench-issue.ts";

const PNG =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
const ORIGIN = "http://127.0.0.1:5173";

function payload(extra: Record<string, unknown> = {}) {
  return {
    route: "/docs/getting-started",
    annotation: {
      selector: "a#work",
      boundingBox: { x: 12, y: 34, width: 120, height: 40 },
      route: "/docs/getting-started",
      tag: "a",
      classes: "link",
      component: "button.spin · root",
      comment: "The link wraps onto the icon",
      state: "idle",
      viewport: { width: 1280, height: 800 },
      brand: "spin",
      mode: "light",
    },
    screenshot: { mediaType: "image/png", data: PNG, width: 1, height: 1 },
    ...extra,
  };
}

function post(
  body: unknown,
  options: {
    origin?: string | null;
    url?: string;
    method?: string;
    contentType?: string | null;
    raw?: string;
  } = {},
): Request {
  const headers: Record<string, string> = {};
  if (options.origin !== null) headers.origin = options.origin ?? ORIGIN;
  if (options.contentType !== null)
    headers["content-type"] = options.contentType ?? "application/json";
  return new Request(`${options.url ?? ORIGIN}${WORKBENCH_ISSUE_PATH}`, {
    method: options.method ?? "POST",
    headers,
    body: options.method === "GET" ? undefined : (options.raw ?? JSON.stringify(body)),
  });
}

describe("workbench annotation endpoint", () => {
  let root: string;

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), "spin-workbench-issue-"));
  });

  afterEach(() => {
    rmSync(root, { recursive: true, force: true });
  });

  it("stores the issue and a bounded local screenshot", async () => {
    const response = await workbenchIssue(root, post(payload()));
    assert.equal(response.status, 201);
    const [issue] = readIssues(root);
    assert.ok(issue);
    const annotation = issue.annotations[0]!;
    assert.equal(annotation.comment, "The link wraps onto the icon");
    assert.equal(annotation.state, "idle");
    assert.deepEqual(annotation.viewport, { width: 1280, height: 800 });
    const evidence = annotation.evidence!;
    assert.deepEqual([evidence.mediaType, evidence.width, evidence.height], ["image/png", 1, 1]);
    assert.equal(evidence.bytes, Buffer.from(PNG, "base64").byteLength);
    assert.deepEqual(readFileSync(join(root, evidence.path)), Buffer.from(PNG, "base64"));
  });

  it("keeps only the path and the isolated component identity", async () => {
    await workbenchIssue(root, post(payload({ route: "/docs?token=private#chapter" })));
    assert.equal(readIssues(root)[0]?.annotations[0]?.route, "/docs");
    await workbenchIssue(
      root,
      post(payload({ route: "/__spin/preview/?tag=docs-toc&token=private" })),
    );
    assert.equal(readIssues(root)[0]?.route, "/__spin/preview/?tag=docs-toc");
  });

  it("keeps a note without a screenshot", async () => {
    const response = await workbenchIssue(root, post(payload({ screenshot: undefined })));
    assert.equal(response.status, 201);
    assert.equal(readIssues(root)[0]?.annotations[0]?.comment, "The link wraps onto the icon");
  });

  it("deleting an issue keeps only the other issue's screenshot", async () => {
    await workbenchIssue(root, post(payload()));
    await workbenchIssue(root, post(payload()));
    const [keep, discard] = readIssues(root);
    removeIssue(root, discard!.id);
    assert.deepEqual(readdirSync(join(root, ".spin/evidence")), [
      basename(keep!.annotations[0]!.evidence!.path),
    ]);
  });

  it("refuses another origin and another host", async () => {
    const foreign = await workbenchIssue(root, post(payload(), { origin: "http://evil.example" }));
    assert.equal(foreign.status, 403);
    const opaque = await workbenchIssue(root, post(payload(), { origin: "null" }));
    assert.equal(opaque.status, 403);
    const missing = await workbenchIssue(root, post(payload(), { origin: null }));
    assert.equal(missing.status, 403);
    const remote = await workbenchIssue(root, post(payload(), { url: "http://10.0.0.5:5173" }));
    assert.equal(remote.status, 403);
  });

  it("ignores a client-supplied evidence path", async () => {
    const base = payload();
    const response = await workbenchIssue(
      root,
      post({
        ...base,
        annotation: {
          ...base.annotation,
          evidence: {
            path: ".spin/evidence/../evil.png",
            mediaType: "image/png",
            width: 1,
            height: 1,
            bytes: 1,
          },
        },
      }),
    );
    assert.equal(response.status, 201);
    const evidence = readIssues(root)[0]?.annotations[0]?.evidence;
    assert.ok(evidence);
    assert.deepEqual(readFileSync(join(root, evidence.path)), Buffer.from(PNG, "base64"));
    assert.deepEqual(readdirSync(join(root, ".spin/evidence")), [basename(evidence.path)]);
  });

  it("takes its root from the host, not the payload", async () => {
    const response = await workbenchIssue(root, post(payload({ root: join(root, "other") })));
    assert.equal(response.status, 201);
    assert.equal(readIssues(root)[0]?.route, "/docs/getting-started");
  });

  it("rejects the wrong method and content type", async () => {
    assert.equal((await workbenchIssue(root, post(null, { method: "GET" }))).status, 405);
    assert.equal(
      (await workbenchIssue(root, post(payload(), { contentType: "text/plain" }))).status,
      415,
    );
  });

  it("caps the request body", async () => {
    const response = await workbenchIssue(
      root,
      post(null, { raw: "{" + " ".repeat(WORKBENCH_ISSUE_LIMIT) }),
    );
    assert.equal(response.status, 413);
  });

  it("refuses an oversized or disguised screenshot", async () => {
    const oversized = payload({
      screenshot: {
        mediaType: "image/png",
        data: "A".repeat(Math.ceil(WORKBENCH_IMAGE_LIMIT / 3) * 4 + 4),
        width: 1,
        height: 1,
      },
    });
    assert.equal((await workbenchIssue(root, post(oversized))).status, 413);
    const disguised = payload({
      screenshot: {
        mediaType: "image/png",
        data: Buffer.from("<script>alert(1)</script>").toString("base64"),
        width: 1,
        height: 1,
      },
    });
    assert.equal((await workbenchIssue(root, post(disguised))).status, 415);
    const huge = payload({
      screenshot: { mediaType: "image/png", data: PNG, width: 8192, height: 8192 },
    });
    assert.equal((await workbenchIssue(root, post(huge))).status, 413);
    const falseSize = payload({
      screenshot: { mediaType: "image/png", data: PNG, width: 5, height: 7 },
    });
    assert.equal((await workbenchIssue(root, post(falseSize))).status, 400);
  });
});
