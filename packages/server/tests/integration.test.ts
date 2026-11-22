import { mkdtemp, mkdir, rm, utimes, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "bun:test";
import assert, { deepStrictEqual, rejects } from "node:assert/strict";
import { designLanguages } from "@spinjs/theme";
import {
  cachedIntegration,
  clearIntegrationCache,
  copyTheme,
  findIntegrationFile,
  findProjectRootIn,
  listThemes,
  loadSpinIntegration,
  validateSpinIntegration,
  readTheme,
  writeTheme,
} from "../src/project/index.ts";

const MINIMAL = designLanguages["minimal"]!;

test("findProjectRootIn discovers a root marked only by spin.ts", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-int-root-"));
  try {
    await mkdir(join(root, "src/pages"), { recursive: true });
    await writeFile(join(root, "spin.ts"), "export default { themes: {} };\n");
    deepStrictEqual(findProjectRootIn(join(root, "src/pages"), root), root);
    deepStrictEqual(findIntegrationFile(root), join(root, "spin.ts"));
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("findProjectRootIn skips non-Spin app helper folders named spin/", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-int-helper-"));
  try {
    await mkdir(join(root, "spin/acme"), { recursive: true });
    await writeFile(join(root, "spin/acme/tokens.json"), JSON.stringify(MINIMAL));
    await mkdir(join(root, "src/lib/spin"), { recursive: true });
    await writeFile(join(root, "src/lib/spin/register.ts"), "export {};\n");
    await mkdir(join(root, "src/lib/components"), { recursive: true });
    deepStrictEqual(findProjectRootIn(join(root, "src/lib/components"), root), root);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("loadSpinIntegration loads embedded spin/ conventions when no spin.ts exists", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-int-embedded-"));
  try {
    await mkdir(join(root, "spin/acme"), { recursive: true });
    await writeFile(join(root, "spin/acme/tokens.json"), JSON.stringify(MINIMAL));
    await writeFile(join(root, "spin/shortcuts.json"), JSON.stringify({ "stack-md": "flex flex-col gap-4" }));

    const loaded = await loadSpinIntegration(root);
    deepStrictEqual(loaded.source, "embedded");
    deepStrictEqual(loaded.file, null);
    deepStrictEqual(loaded.integration.brand, "acme");
    deepStrictEqual(loaded.integration.utilities, undefined);
    deepStrictEqual(loaded.integration.componentsDir, join(root, "spin/components"));
    deepStrictEqual(loaded.integration.primitivesDir, join(root, "spin/primitives"));
    deepStrictEqual(loaded.integration.shortcuts, { "stack-md": "flex flex-col gap-4" });
    assert("acme" in loaded.integration.themes);
    deepStrictEqual(cachedIntegration(root)?.integration.brand, "acme");
  } finally {
    clearIntegrationCache(root);
    await rm(root, { recursive: true, force: true });
  }
});

test("loadSpinIntegration imports root spin.ts calling a local ./spin/index.ts design system", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-int-local-"));
  try {
    await mkdir(join(root, "spin/marketing"), { recursive: true });
    await writeFile(join(root, "spin/marketing/tokens.json"), JSON.stringify(MINIMAL));
    await writeFile(
      join(root, "spin/index.ts"),
      `import marketing from "./marketing/tokens.json" with { type: "json" };
import { join } from "node:path";
export function designSystem(opts: { brand: "marketing"; utilities?: readonly string[] | "*"; include?: readonly string[] }) {
  return {
    themes: { marketing },
    brand: opts.brand,
    prefix: "acme",
    componentsDir: join(import.meta.dirname, "components"),
    primitivesDir: join(import.meta.dirname, "primitives"),
    utilities: opts.utilities,
    include: opts.include,
  };
}
`,
    );
    await writeFile(
      join(root, "spin.ts"),
      `import { designSystem } from "./spin/index.ts";
export default designSystem({
  brand: "marketing",
  utilities: ["layout", "spacing"],
  include: ["src/migrated/**"],
});
`,
    );

    const loaded = await loadSpinIntegration(root);
    deepStrictEqual(loaded.source, "module");
    deepStrictEqual(loaded.file, join(root, "spin.ts"));
    deepStrictEqual(loaded.integration.brand, "marketing");
    deepStrictEqual(loaded.integration.prefix, "acme");
    deepStrictEqual(loaded.integration.componentsDir, join(root, "spin/components"));
    deepStrictEqual(loaded.integration.primitivesDir, join(root, "spin/primitives"));
    deepStrictEqual(loaded.integration.utilities, ["layout", "spacing"]);
    deepStrictEqual(loaded.integration.include, ["src/migrated/**"]);
    assert("marketing" in loaded.integration.themes);
    deepStrictEqual(cachedIntegration(root)?.file, join(root, "spin.ts"));
  } finally {
    clearIntegrationCache(root);
    await rm(root, { recursive: true, force: true });
  }
});

test("loadSpinIntegration imports root spin.ts from a workspace package exports['./spin']", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-int-pkg-"));
  try {
    const pkgDir = join(root, "node_modules/@acme/design");
    await mkdir(join(pkgDir, "spin/editor"), { recursive: true });
    await writeFile(
      join(pkgDir, "package.json"),
      JSON.stringify({
        name: "@acme/design",
        type: "module",
        exports: { "./spin": "./spin/index.ts" },
      }),
    );
    await writeFile(join(pkgDir, "spin/editor/tokens.json"), JSON.stringify(MINIMAL));
    await writeFile(
      join(pkgDir, "spin/index.ts"),
      `import editor from "./editor/tokens.json" with { type: "json" };
import { join } from "node:path";
export function designSystem(opts: { brand: "editor"; strictness?: "strict" | "balanced" | "lenient" }) {
  return {
    themes: { editor },
    brand: opts.brand,
    componentsDir: join(import.meta.dirname, "components"),
    strictness: opts.strictness ?? "strict",
  };
}
`,
    );
    await writeFile(
      join(root, "spin.ts"),
      `import { designSystem } from "@acme/design/spin";
export default designSystem({ brand: "editor", strictness: "lenient" });
`,
    );

    const loaded = await loadSpinIntegration(root);
    deepStrictEqual(loaded.source, "module");
    deepStrictEqual(loaded.integration.brand, "editor");
    deepStrictEqual(loaded.integration.strictness, "lenient");
    deepStrictEqual(loaded.integration.componentsDir, join(pkgDir, "spin/components"));
    assert("editor" in loaded.integration.themes);
  } finally {
    clearIntegrationCache(root);
    await rm(root, { recursive: true, force: true });
  }
});

test("loadSpinIntegration reloads spin.ts when mtime advances", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-int-mtime-"));
  try {
    const file = join(root, "spin.ts");
    await writeFile(
      file,
      `export default { themes: { alpha: {} }, brand: "alpha", strictness: "strict" };\n`,
    );
    const first = await loadSpinIntegration(root);
    deepStrictEqual(first.integration.strictness, "strict");

    await writeFile(
      file,
      `export default { themes: { alpha: {} }, brand: "alpha", strictness: "lenient" };\n`,
    );
    const future = new Date(Date.now() + 5000);
    await utimes(file, future, future);

    const second = await loadSpinIntegration(root);
    deepStrictEqual(second.integration.strictness, "lenient");
  } finally {
    clearIntegrationCache(root);
    await rm(root, { recursive: true, force: true });
  }
});

test("loadSpinIntegration fails loudly on unknown brand or malformed export", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-int-bad-"));
  try {
    await writeFile(
      join(root, "spin.ts"),
      `export default { themes: { alpha: {} }, brand: "missing" };\n`,
    );
    await rejects(
      () => loadSpinIntegration(root),
      /brand "missing" is not in themes \(alpha\)/,
    );

    const noDefault = await mkdtemp(join(tmpdir(), "spin-int-nodefault-"));
    try {
      await writeFile(join(noDefault, "spin.ts"), `export const x = 1;\n`);
      await rejects(() => loadSpinIntegration(noDefault), /missing default export/);
    } finally {
      clearIntegrationCache(noDefault);
      await rm(noDefault, { recursive: true, force: true });
    }
  } finally {
    clearIntegrationCache(root);
    await rm(root, { recursive: true, force: true });
  }
});

test("validateSpinIntegration accepts and checks the full integration contract", () => {
  const integration = validateSpinIntegration({
    themes: {},
    dsRoot: "spin/design",
    componentsDirs: ["spin/components", "packages/ui/src"],
    primitivesDirs: ["spin/primitives"],
    appShortcuts: { "cmd-k": "flex gap-4" },
    include: ["src/migrated/**", "!src/legacy/**"],
  }, "test");
  deepStrictEqual(integration.dsRoot, "spin/design");
  deepStrictEqual(integration.componentsDirs, ["spin/components", "packages/ui/src"]);
  deepStrictEqual(integration.primitivesDirs, ["spin/primitives"]);
  deepStrictEqual(integration.appShortcuts, { "cmd-k": "flex gap-4" });
  deepStrictEqual(integration.include, ["src/migrated/**", "!src/legacy/**"]);

  const malformed: readonly [string, unknown, RegExp][] = [
    ["dsRoot", 3, /"dsRoot" must be a string/],
    ["componentsDirs", "spin/components", /"componentsDirs" must be an array of strings/],
    ["primitivesDirs", [1], /"primitivesDirs" must be an array of strings/],
    ["appShortcuts", { "cmd-k": 2 }, /"appShortcuts" must be a record of strings/],
    ["include", "src/legacy/**", /"include" must be an array of glob strings/],
  ];
  for (const [field, value, pattern] of malformed) {
    assert.throws(
      () => validateSpinIntegration({ themes: {}, [field]: value }, "test"),
      pattern,
    );
  }
});

test("project theme service serves read-only brand themes from spin.ts and forks explicitly", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-int-service-"));
  try {
    await writeFile(
      join(root, "spin.ts"),
      `export default { themes: { marketing: ${JSON.stringify(MINIMAL)} }, brand: "marketing" };\n`,
    );
    const listed = await listThemes(root);
    deepStrictEqual(listed.map((t) => [t.name, t.origin]), [["marketing", "brand"]]);

    const read = await readTheme(root, "marketing");
    assert(read.text !== null && read.text.includes("$description"));

    const refused = await writeTheme(root, "marketing", read.text);
    assert.match(refused.error ?? "", /read-only/);

    const forked = await copyTheme(root, "marketing", "campaign");
    deepStrictEqual(forked.error, null);
    const after = await listThemes(root);
    deepStrictEqual(
      after.map((t) => [t.name, t.origin]),
      [["campaign", "local"], ["marketing", "brand"]],
    );
  } finally {
    clearIntegrationCache(root);
    await rm(root, { recursive: true, force: true });
  }
});
