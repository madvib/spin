import { deepStrictEqual } from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, describe, it } from "node:test";
import type { Hono } from "hono";
import { createSpinApp } from "../../src/api/index.ts";
import { createWorkbenchSnapshotStore } from "../../src/workbench/snapshot.ts";

describe("workbench assets over HTTP", () => {
  let dir: string;
  let app: Hono;
  const store = createWorkbenchSnapshotStore();

  before(() => {
    dir = mkdtempSync(join(tmpdir(), "spin-workbench-"));
    deepStrictEqual(store.empty(), true);
    store.publish({
      reads: [
        {
          file: "src/app.tsx",
          line: 3,
          utility: "text-primary",
          token: "color.primary",
          property: "color",
          variable: "--color-primary",
        },
      ],
      themes: {
        brand: {
          color: {
            primary: { $type: "color", $value: "#ff0000" },
            secondary: { $type: "color", $value: "{color.primary}" },
          },
        },
      },
      palettes: {},
      spacings: {},
    });
    deepStrictEqual(store.empty(), false);
    app = createSpinApp({ root: dir, base: "/rpc", workbench: store });
  });

  after(() => {
    rmSync(dir, { recursive: true, force: true });
  });

  const get = async (path: string): Promise<{ response: Response; body: string }> => {
    const response = await app.request(path);
    return { response, body: await response.text() };
  };

  it("serves reads, catalog, and token details from the published snapshot", async () => {
    const reads = await get("/workbench/reads.json?file=src%2Fapp.tsx");
    deepStrictEqual(reads.response.status, 200);
    deepStrictEqual(reads.response.headers.get("cache-control"), "no-store");
    deepStrictEqual(
      (JSON.parse(reads.body) as { token: string }[]).map((row) => row.token),
      ["color.primary"],
    );

    const catalog = JSON.parse((await get("/workbench/catalog.json")).body) as {
      theme: string;
      tokens: { token: string }[];
    };
    deepStrictEqual(catalog.theme, "brand");
    deepStrictEqual(catalog.tokens.some((token) => token.token === "color.primary"), true);

    const details = JSON.parse((await get("/workbench/token.json?token=color.primary")).body) as {
      variable: string;
      value: string;
    };
    deepStrictEqual(details.variable, "--color-primary");
    deepStrictEqual(details.value, "#ff0000");

    deepStrictEqual((await get("/workbench/token.json?token=color.missing")).response.status, 404);
    deepStrictEqual((await get("/workbench/unknown.json")).response.status, 404);
  });

  it("serves element matches, primitives, preview CSS, and components", async () => {
    const element = JSON.parse((await get("/workbench/element.json?classes=text-primary")).body) as {
      reads: { token: string }[];
    };
    deepStrictEqual(
      element.reads.map((read) => read.token),
      ["color.primary"],
    );

    const primitives = JSON.parse((await get("/workbench/primitives.json")).body) as {
      primitives: unknown[];
    };
    deepStrictEqual(primitives.primitives.length > 0, true);

    const preview = await get("/workbench/preview.css?token=color.primary&value=%23ff0000");
    deepStrictEqual(preview.response.status, 200);
    deepStrictEqual(preview.response.headers.get("content-type")?.startsWith("text/css"), true);
    deepStrictEqual(preview.body.startsWith("@layer theme{"), true);
    deepStrictEqual(
      (await get("/workbench/preview.css?token=color.primary&value=nope")).response.status,
      404,
    );

    const components = JSON.parse((await get("/workbench/components.json")).body) as unknown;
    deepStrictEqual(Array.isArray(components), true);
  });

  it("accepts an issue on the workbench mount", async () => {
    const response = await app.request("/workbench/issue", {
      method: "POST",
      headers: { origin: "http://localhost", "content-type": "application/json" },
      body: JSON.stringify({
        route: "/",
        annotation: {
          selector: "#stage",
          boundingBox: { x: 0, y: 0, width: 10, height: 10 },
          route: "/",
          tag: "main",
          comment: "Align the stage",
        },
      }),
    });
    deepStrictEqual(response.status, 201);
    const saved = (await response.json()) as { issue: { route: string } };
    deepStrictEqual(saved.issue.route, "/");
  });
});


describe("issue evidence over HTTP", () => {
  let dir: string;
  let app: Hono;
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x01, 0x02]);

  before(() => {
    dir = mkdtempSync(join(tmpdir(), "spin-issues-"));
    mkdirSync(join(dir, ".spin/evidence"), { recursive: true });
    writeFileSync(join(dir, ".spin/evidence/shot_1.png"), png);
    const stamp = "2026-01-01T00:00:00.000Z";
    const annotation = {
      selector: "#stage",
      boundingBox: { x: 0, y: 0, width: 10, height: 10 },
      route: "/",
      tag: "main",
      comment: "Align the stage",
    };
    const base = { route: "/", createdAt: stamp, updatedAt: stamp, annotations: [annotation] };
    writeFileSync(
      join(dir, ".spin/issues.json"),
      JSON.stringify({
        issues: [
          {
            ...base,
            id: "iss_with_image",
            title: "With image",
            status: "open",
            annotations: [
              {
                ...annotation,
                evidence: {
                  path: ".spin/evidence/shot_1.png",
                  mediaType: "image/png",
                  width: 1,
                  height: 1,
                  bytes: png.byteLength,
                },
              },
            ],
          },
          { ...base, id: "iss_text_only", title: "Text only", status: "open" },
        ],
      }),
    );
    app = createSpinApp({ root: dir, base: "/rpc" });
  });

  after(() => {
    rmSync(dir, { recursive: true, force: true });
  });

  it("serves a stored evidence image by issue id", async () => {
    const response = await app.request("/workbench/issue-image?id=iss_with_image");
    deepStrictEqual(response.status, 200);
    deepStrictEqual(response.headers.get("content-type"), "image/png");
    deepStrictEqual(response.headers.get("cache-control"), "no-store");
    deepStrictEqual(
      Buffer.from(await response.arrayBuffer()),
      readFileSync(join(dir, ".spin/evidence/shot_1.png")),
    );
  });

  it("404s for an unknown issue, an issue without evidence, or no id", async () => {
    deepStrictEqual((await app.request("/workbench/issue-image?id=iss_missing")).status, 404);
    deepStrictEqual((await app.request("/workbench/issue-image?id=iss_text_only")).status, 404);
    deepStrictEqual((await app.request("/workbench/issue-image")).status, 404);
  });
});

describe("workbench host", () => {
  it("switches the library flag and editor mount with the side root", async () => {
    const dir = mkdtempSync(join(tmpdir(), "spin-workbench-host-"));
    try {
      const studio = join(dir, "studio");
      mkdirSync(studio, { recursive: true });
      writeFileSync(join(studio, "index.html"), "<!doctype html>");
      const app = createSpinApp({ root: dir, base: "/__spin/rpc", studioDir: studio });
      const host = await app.request("/__spin/studio/");
      const html = await host.text();
      deepStrictEqual(html.includes('src="/__spin/workbench/workbench.js"'), true);
      deepStrictEqual(html.includes("?library"), false);
      const moved = await app.request("/__spin/studio/themes/type");
      deepStrictEqual(moved.headers.get("location"), "/__spin/editor/themes/type");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
