import { afterEach, test } from "bun:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, rm, utimes, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { designLanguages } from "@spinjs/theme";
import { clearIntegrationCache, loadSpinIntegration } from "../src/project/index.ts";

const MINIMAL = designLanguages["minimal"]!;
const roots: string[] = [];

afterEach(async () => {
  for (const root of roots.splice(0)) {
    clearIntegrationCache(root);
    await rm(root, { recursive: true, force: true });
  }
});

async function touch(file: string): Promise<void> {
  const at = new Date(Date.now() + 5000);
  await utimes(file, at, at);
}

async function fixture(): Promise<{ root: string; manifest: string; index: string }> {
  const root = await mkdtemp(join(tmpdir(), "spin-int-hmr-"));
  roots.push(root);
  await mkdir(join(root, "spin"), { recursive: true });
  await writeFile(join(root, "spin/tokens.json"), JSON.stringify(MINIMAL));
  const manifest = join(root, "spin/manifest.gen.ts");
  await writeFile(
    manifest,
    `import tokens from "./tokens.json" with { type: "json" };\n` +
      `export const theme = tokens;\n` +
      `export const brand = "alpha";\n`,
  );
  const index = join(root, "spin/index.ts");
  await writeFile(
    index,
    `import { brand, theme } from "./manifest.gen.ts";\n` +
      `export function design() {\n` +
      `  return { themes: { [brand]: theme }, brand, dsRoot: import.meta.dirname, prefix: "acme" };\n` +
      `}\n`,
  );
  await writeFile(
    join(root, "spin.ts"),
    `import { design } from "./spin/index.ts";\nexport default design();\n`,
  );
  return { root, manifest, index };
}

test("editing a transitive manifest and its tokens reloads spin.ts without touching spin.ts", async () => {
  const { root, manifest } = await fixture();
  const first = await loadSpinIntegration(root);
  assert.equal(first.integration.brand, "alpha");
  assert.equal(first.integration.dsRoot, join(root, "spin"));
  assert.equal(first.integration.themes["alpha"]?.["$description"], MINIMAL["$description"]);

  await writeFile(join(root, "spin/tokens.json"), JSON.stringify({
    ...MINIMAL,
    $description: "retuned tokens",
  }));
  await writeFile(
    manifest,
    `import tokens from "./tokens.json" with { type: "json" };\n` +
      `export const theme = tokens;\n` +
      `export const brand = "beta";\n`,
  );
  await touch(manifest);

  const second = await loadSpinIntegration(root);
  assert.equal(second.integration.brand, "beta");
  assert.equal(second.integration.themes["beta"]?.["$description"], "retuned tokens");
  assert.equal("alpha" in second.integration.themes, false);
});

test("editing an imported design-system index reloads the values it exports", async () => {
  const { root, index } = await fixture();
  const first = await loadSpinIntegration(root);
  assert.equal(first.integration.prefix, "acme");
  assert.equal(first.integration.brand, "alpha");

  await writeFile(
    index,
    `import { brand, theme } from "./manifest.gen.ts";\n` +
      `export function design() {\n` +
      `  return { themes: { beta: theme }, brand: "beta", dsRoot: import.meta.dirname, prefix: "orbit" };\n` +
      `}\n`,
  );
  await touch(index);

  const second = await loadSpinIntegration(root);
  assert.equal(second.integration.prefix, "orbit");
  assert.equal(second.integration.brand, "beta");
  assert.equal(second.integration.themes["beta"]?.["$description"], MINIMAL["$description"]);
});
