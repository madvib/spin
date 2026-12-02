import assert, { deepStrictEqual } from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { type Daemon, startDaemon } from "@spinjs/server/daemon";
import { createSpinClient, type SpinClient, createSpinApp } from "../../src/api/index.ts";

/**
 * The mini-shadcn path, end to end: list machines, read one's variants,
 * copy a variant into a fresh project. A real daemon serving over HTTP
 * and the typed client the studio and CLI both use — no mocks.
 */
describe("daemon components over HTTP", () => {
  let dir: string;
  let daemon: Daemon;
  let client: SpinClient;

  before(async () => {
    dir = mkdtempSync(join(tmpdir(), "spin-components-"));
    daemon = await startDaemon({ root: dir, app: createSpinApp({ root: dir, base: "/rpc" }), port: 0 });
    client = createSpinClient(daemon.url);
  });

  after(async () => {
    daemon.close();
    rmSync(dir, { recursive: true, force: true });
  });

  it("lists spin components with their variant names and manifests", async () => {
    const listed = await client.components.list({});
    const tree = listed.find((c) => c.name === "tree-view");
    assert(tree !== undefined, "tree-view is listed");
    assert(tree.kind === "spin", "tree-view is a spin component");
    if (tree.kind !== "spin") return;
    deepStrictEqual(tree.source, "library");
    deepStrictEqual(tree.variants, ["basic", "loading"]);
    assert(tree.manifest.parts.includes("root"), "the manifest names parts");
    assert(tree.manifest.slots.includes("item"), "and slots");
    assert(tree.manifest.readers.length > 0, "and readers");
    assert(tree.manifest.methods.length > 0, "and methods");

    const card = listed.find((c) => c.name === "card");
    assert(card !== undefined && card.kind === "css", "card graduated to a css primitive");
  });

  it("wildcards the tag when the served root names no moniker", async () => {
    const listed = await client.components.list({});
    const tree = listed.find((c) => c.name === "tree-view");
    assert(tree !== undefined && tree.kind === "spin");
    if (tree.kind !== "spin") return;
    deepStrictEqual(
      tree.tags,
      ["*-tree-view"],
      "a nameless root gets a wildcard, never an invented prefix",
    );
  });

  it("carries the served project's moniker in the tag", async () => {
    const { writeFileSync, rmSync } = await import("node:fs");
    const manifest = join(dir, "package.json");
    writeFileSync(
      manifest,
      JSON.stringify({ name: "@acme/shopfront" }),
      "utf8",
    );
    try {
      const listed = await client.components.list({});
      const tree = listed.find((c) => c.name === "tree-view");
      assert(tree !== undefined && tree.kind === "spin");
      if (tree.kind !== "spin") return;
      deepStrictEqual(
        tree.tags,
        ["shopfront-tree-view"],
        "the tag carries the project's own moniker",
      );
    } finally {
      rmSync(manifest, { force: true });
    }
  });

  it("serves a spin component's variants with copy-ready markup", async () => {
    const { examples } = await client.components.examples({
      name: "tree-view",
    });
    deepStrictEqual(examples.length, 2);
    const basic = examples.find((v) => v.stem === "basic");
    assert(basic !== undefined);
    deepStrictEqual(basic.copyable, true);
    assert(
      basic.html.includes("BranchControl("),
      "the markup names the element",
    );
  });

  it("serves spin contracts with tags, component tokens, and empty incidental reads", async () => {
    const result = await client.components.contract({ name: "tree-view" });
    assert(!("error" in result), "tree-view resolves");
    if ("error" in result) return;
    assert(result.kind === "spin", "tree-view is a spin component");
    if (result.kind !== "spin") return;
    deepStrictEqual(
      result.tags,
      ["*-tree-view"],
      "the contract carries the wildcard tag for a nameless root",
    );
    deepStrictEqual(result.reads, [], "spin components report no incidental utility reads");
    deepStrictEqual(result.variants, ["basic", "loading"]);

    const card = await client.components.contract({ name: "card" });
    assert(!("error" in card) && card.kind === "css", "card contract resolves as css");
    if ("error" in card || card.kind !== "css") return;
    assert(card.component.some((t) => t.path === "card.padding"), "card exposes card.* theme tokens");
  });

  it("copies a variant into the project at its known location", async () => {
    const copied = await client.components.copy({
      name: "tree-view",
      example: "basic",
      root: dir,
    });
    deepStrictEqual(copied.error, null);
    deepStrictEqual(copied.file, join("spin", "components", "tree-view", "basic.spin"));
    deepStrictEqual(copied.tag, "*-tree-view-basic", "the copy names its wildcard tag for a nameless root");
    const written = join(dir, "spin", "components", "tree-view", "basic.spin");
    assert(existsSync(written), "the file lands in the project");
    const writtenText = readFileSync(written, "utf8");
    assert(
      writtenText.includes('from "@spinjs/components"'),
      "with the variant's markup rewritten to @spinjs/components",
    );
    assert(
      writtenText.includes("BranchControl("),
      "copied component uses noun-first part bags",
    );

    for (const [name, factory] of [
      ["carousel", "carousel"],
      ["cascade-select", "cascade"],
    ] as const) {
      const extra = await client.components.copy({ name, example: "basic", root: dir });
      deepStrictEqual(extra.error, null);
      const extraText = readFileSync(join(dir, extra.file!), "utf8");
      assert(
        extraText.includes(`import { ${factory} } from "@spinjs/components"`),
        `${name} rewrites import to root @spinjs/components export`,
      );
    }
  });

  it("refuses an unknown example without writing", async () => {
    const copied = await client.components.copy({
      name: "tree-view",
      example: "nope",
      root: dir,
    });
    deepStrictEqual(copied.file, null);
    assert(copied.error !== null);
  });

  it("preserves a customized component when asked to copy the same example again", async () => {
    const copied = await client.components.copy({ name: "select", example: "basic", root: dir });
    deepStrictEqual(copied.error, null);
    const file = join(dir, copied.file!);
    assert.match(readFileSync(file, "utf8"), /select/);
    const customized = '<button>My customized select</button>\n';
    writeFileSync(file, customized);
    const repeated = await client.components.copy({ name: "select", example: "basic", root: dir });
    assert.match(repeated.error ?? "", /already exists.*select.*basic\.spin/i);
    deepStrictEqual(readFileSync(file, "utf8"), customized);
  });

  it("allows one concurrent copy to create an example", async () => {
    const copies = await Promise.all([
      client.components.copy({ name: "tree-view", example: "loading", root: dir }),
      client.components.copy({ name: "tree-view", example: "loading", root: dir }),
    ]);
    deepStrictEqual(copies.map((copy) => copy.error === null ? "created" : "already exists").sort(), ["already exists", "created"]);
    const refused = copies.find((copy) => copy.error !== null);
    assert.match(refused?.error ?? "", /already exists.*tree-view.*loading\.spin/i);
    assert.match(readFileSync(join(dir, "spin/components/tree-view/loading.spin"), "utf8"), /loadChildren/);
  });
});
