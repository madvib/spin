import { mkdtemp, mkdir, rm, utimes, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "bun:test";
import assert, { deepStrictEqual, rejects } from "node:assert/strict";
import { demoPalettes, demoSpacings, designLanguages, expandExtends } from "@spinjs/theme";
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
const AURORA = demoPalettes["aurora"]!;
const COMPACT = demoSpacings["compact"]!;

const AMBER = {
  $extends: "minimal",
  modes: ["light", "dark"],
  color: { primary: { $value: "#0f766e" } },
};
const ZEBRA = {
  $extends: "minimal",
  modes: ["light", "dark"],
  color: { primary: { $value: "#7c3aed" } },
};

async function packageFixture(): Promise<string> {
  const root = await mkdtemp(join(import.meta.dir, ".tmp-discovery-package-"));
  await mkdir(join(root, "spin/amber/themes"), { recursive: true });
  await mkdir(join(root, "spin/zebra"), { recursive: true });
  await mkdir(join(root, "spin/components/notice"), { recursive: true });
  await mkdir(join(root, "spin/primitives"), { recursive: true });
  await writeFile(
    join(root, "package.json"),
    JSON.stringify({
      name: "@acme/orbit",
      version: "0.1.0",
      type: "module",
      exports: { ".": { types: "./index.d.ts", default: "./index.js" } },
    }),
  );
  await writeFile(
    join(root, "spin/amber/tokens.json"),
    JSON.stringify(AMBER),
  );
  await writeFile(
    join(root, "spin/amber/brand.json"),
    JSON.stringify({ name: "amber", icons: { collection: "lucide" } }),
  );
  await writeFile(
    join(root, "spin/amber/themes/ocean.palette.json"),
    JSON.stringify(AURORA),
  );
  await writeFile(
    join(root, "spin/amber/themes/tight.spacing.json"),
    JSON.stringify(COMPACT),
  );
  await writeFile(
    join(root, "spin/zebra/tokens.json"),
    JSON.stringify(ZEBRA),
  );
  await writeFile(
    join(root, "spin/zebra/brand.json"),
    JSON.stringify({ name: "zebra" }),
  );
  await writeFile(join(root, "spin/styles.css"), "/* package styles */\n");
  await writeFile(
    join(root, "spin/components/notice/note.spin"),
    '<span class="notice">Package note</span>\n',
  );
  await writeFile(
    join(root, "spin/primitives/index.ts"),
    'export { button } from "@spinjs/spin/primitives";\n',
  );
  await writeFile(
    join(root, "spin/manifest.gen.ts"),
    `import amber_tokens from "./amber/tokens.json" with { type: "json" };
import amber_ocean_palette from "./amber/themes/ocean.palette.json" with { type: "json" };
import amber_tight_spacing from "./amber/themes/tight.spacing.json" with { type: "json" };
import zebra_tokens from "./zebra/tokens.json" with { type: "json" };

export default {
  root: import.meta.dirname,
  brands: {
    "amber": amber_tokens,
    "zebra": zebra_tokens,
  } as const,
  palettes: {
    "ocean": amber_ocean_palette,
  } as const,
  spacings: {
    "tight": amber_tight_spacing,
  } as const,
  icons: { collection: "lucide" } as const,
  specifierPrefix: "@acme/orbit",
  stylesFile: "./styles.css",
  componentsDirs: ["./components"] as const,
  primitivesDirs: ["./primitives"] as const,
} as const;
`,
  );
  await writeFile(
    join(root, "spin/index.ts"),
    `import { createDesignSystem } from "@spinjs/dev/design-system";
import manifest from "./manifest.gen.ts";

export default createDesignSystem(manifest, { prefix: "nebula" });
`,
  );
  await writeFile(
    join(root, "index.js"),
    `import { createDesignSystem } from "@spinjs/dev/design-system";
import manifest from "./spin/manifest.gen.js";

export default createDesignSystem(manifest, { prefix: "nebula" });
`,
  );
  return root;
}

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

    const loaded = await loadSpinIntegration(root);
    deepStrictEqual(loaded.source, "embedded");
    deepStrictEqual(loaded.file, null);
    deepStrictEqual(loaded.integration.brand, "acme");
    deepStrictEqual(loaded.integration.utilities, undefined);
    deepStrictEqual(loaded.integration.componentsDir, join(root, "spin/components"));
    deepStrictEqual(loaded.integration.primitivesDir, join(root, "spin/primitives"));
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
    include: ["src/migrated/**", "!src/legacy/**"],
  }, "test");
  deepStrictEqual(integration.dsRoot, "spin/design");
  deepStrictEqual(integration.componentsDirs, ["spin/components", "packages/ui/src"]);
  deepStrictEqual(integration.primitivesDirs, ["spin/primitives"]);
  deepStrictEqual(integration.include, ["src/migrated/**", "!src/legacy/**"]);

  const malformed: readonly [string, unknown, RegExp][] = [
    ["dsRoot", 3, /"dsRoot" must be a string/],
    ["componentsDirs", "spin/components", /"componentsDirs" must be an array of strings/],
    ["primitivesDirs", [1], /"primitivesDirs" must be an array of strings/],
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

test("loadSpinIntegration discovers a local design-system entry and preserves its identity", async () => {
  const root = await packageFixture();
  try {
    const loaded = await loadSpinIntegration(root);
    deepStrictEqual(loaded.source, "module");
    deepStrictEqual(loaded.file, join(root, "spin/index.ts"));
    deepStrictEqual(loaded.integration.dsRoot, join(root, "spin"));
    deepStrictEqual(loaded.integration.brand, undefined);
    deepStrictEqual(Object.keys(loaded.integration.themes).sort(), ["amber", "zebra"]);
    deepStrictEqual(loaded.integration.prefix, "nebula");
    deepStrictEqual(loaded.integration.specifierPrefix, "@acme/orbit");
    deepStrictEqual(loaded.integration.stylesFile, join(root, "spin/styles.css"));
    deepStrictEqual(loaded.integration.componentsDirs, [join(root, "spin/components")]);
    deepStrictEqual(loaded.integration.primitivesDirs, [join(root, "spin/primitives")]);
    deepStrictEqual(loaded.integration.icons, { collection: "lucide" });
    deepStrictEqual(Object.keys(loaded.integration.palettes ?? {}), ["ocean"]);
    deepStrictEqual(Object.keys(loaded.integration.spacings ?? {}), ["tight"]);
    const expanded = expandExtends(loaded.integration.themes.amber!);
    deepStrictEqual(
      (
        (expanded["color"] as Record<string, unknown> | undefined)?.["accent"] as
          | { $value?: unknown }
          | undefined
      )?.$value,
      "#006974",
    );
    deepStrictEqual(cachedIntegration(root)?.file, join(root, "spin/index.ts"));
  } finally {
    clearIntegrationCache(root);
    await rm(root, { recursive: true, force: true });
  }
});

test("root integration module overrides local entry selection, and removing it restores all brands", async () => {
  const root = await packageFixture();
  try {
    await writeFile(
      join(root, "spin.ts"),
      `import designSystem from "./spin/index.ts";
export default designSystem({ brand: "zebra", utilities: ["layout", "spacing"], include: ["src/**"] });
`,
    );
    const selected = await loadSpinIntegration(root);
    deepStrictEqual(selected.file, join(root, "spin.ts"));
    deepStrictEqual(selected.integration.brand, "zebra");
    deepStrictEqual(Object.keys(selected.integration.themes), ["zebra"]);
    deepStrictEqual(selected.integration.prefix, "nebula");
    deepStrictEqual(selected.integration.specifierPrefix, "@acme/orbit");
    deepStrictEqual(selected.integration.utilities, ["layout", "spacing"]);
    deepStrictEqual(selected.integration.include, ["src/**"]);

    await rm(join(root, "spin.ts"));
    const restored = await loadSpinIntegration(root);
    deepStrictEqual(restored.file, join(root, "spin/index.ts"));
    deepStrictEqual(restored.integration.brand, undefined);
    deepStrictEqual(Object.keys(restored.integration.themes).sort(), ["amber", "zebra"]);
    deepStrictEqual(restored.integration.utilities, undefined);
  } finally {
    clearIntegrationCache(root);
    await rm(root, { recursive: true, force: true });
  }
});

test("an explicit integration override wins over a root module and local entry", async () => {
  const root = await packageFixture();
  try {
    await writeFile(
      join(root, "spin.ts"),
      `import designSystem from "./spin/index.ts";\nexport default designSystem({ brand: "zebra" });\n`,
    );
    const explicitPath = join(root, "override.mjs");
    await writeFile(
      explicitPath,
      `export default { themes: { override: { $extends: "minimal" } }, brand: "override", prefix: "chosen" };\n`,
    );
    const byPath = await loadSpinIntegration(root, explicitPath);
    deepStrictEqual(byPath.source, "explicit");
    deepStrictEqual(byPath.integration.brand, "override");
    deepStrictEqual(byPath.integration.prefix, "chosen");

    const byValue = await loadSpinIntegration(root, {
      themes: { inline: { $extends: "minimal" } },
      brand: "inline",
      specifierPrefix: "@custom/ui",
    });
    deepStrictEqual(byValue.source, "explicit");
    deepStrictEqual(byValue.integration.specifierPrefix, "@custom/ui");

    const rootModule = await loadSpinIntegration(root);
    deepStrictEqual(rootModule.integration.brand, "zebra");
  } finally {
    clearIntegrationCache(root);
    await rm(root, { recursive: true, force: true });
  }
});

test("embedded fallback exposes all brands without persisting the first sorted brand", async () => {
  const root = await mkdtemp(join(import.meta.dir, ".tmp-discovery-embedded-"));
  try {
    await mkdir(join(root, "spin/amber"), { recursive: true });
    await mkdir(join(root, "spin/zebra"), { recursive: true });
    await writeFile(join(root, "spin/amber/tokens.json"), JSON.stringify(AMBER));
    await writeFile(join(root, "spin/zebra/tokens.json"), JSON.stringify(ZEBRA));
    const loaded = await loadSpinIntegration(root);
    deepStrictEqual(loaded.source, "embedded");
    deepStrictEqual(loaded.file, null);
    deepStrictEqual(loaded.integration.brand, undefined);
    deepStrictEqual(Object.keys(loaded.integration.themes).sort(), ["amber", "zebra"]);
    deepStrictEqual(loaded.integration.dsRoot, join(root, "spin"));

    const single = await mkdtemp(join(import.meta.dir, ".tmp-discovery-single-"));
    try {
      await mkdir(join(single, "spin/amber"), { recursive: true });
      await writeFile(join(single, "spin/amber/tokens.json"), JSON.stringify(AMBER));
      const only = await loadSpinIntegration(single);
      deepStrictEqual(only.source, "embedded");
      deepStrictEqual(only.integration.brand, "amber");
    } finally {
      clearIntegrationCache(single);
      await rm(single, { recursive: true, force: true });
    }
  } finally {
    clearIntegrationCache(root);
    await rm(root, { recursive: true, force: true });
  }
});

test("an unrelated helper module named spin/index.ts is never executed", async () => {
  const root = await mkdtemp(join(import.meta.dir, ".tmp-discovery-helper-"));
  try {
    await mkdir(join(root, "spin/amber"), { recursive: true });
    await writeFile(join(root, "spin/amber/tokens.json"), JSON.stringify(AMBER));
    await writeFile(
      join(root, "spin/index.ts"),
      `throw new Error("helper module executed");\n`,
    );
    const loaded = await loadSpinIntegration(root);
    deepStrictEqual(loaded.source, "embedded");
    deepStrictEqual(loaded.integration.brand, "amber");
    assert(Object.hasOwn(loaded.integration.themes, "amber"));
  } finally {
    clearIntegrationCache(root);
    await rm(root, { recursive: true, force: true });
  }
});

test("a recognized but broken local design-system entry fails loudly with its source", async () => {
  const root = await packageFixture();
  try {
    const entry = join(root, "spin/index.ts");
    await writeFile(
      entry,
      `import { createDesignSystem } from "@spinjs/dev/design-system";\nimport manifest from "./manifest.gen.ts";\nexport const onlyNamed = createDesignSystem;\n`,
    );
    await rejects(
      () => loadSpinIntegration(root),
      (error: unknown) => {
        assert(error instanceof Error);
        assert.match(error.message, /missing default export/);
        assert.match(error.message, /spin[\\/]index\.ts/);
        return true;
      },
    );

    await writeFile(
      entry,
      `import { createDesignSystem } from "@spinjs/dev/design-system";\nimport manifest from "./manifest.gen.ts";\nexport default {\n`,
    );
    await rejects(
      () => loadSpinIntegration(root),
      (error: unknown) => {
        assert(error instanceof Error);
        assert.match(error.message, /spin[\\/]index\.ts/);
        return true;
      },
    );
  } finally {
    clearIntegrationCache(root);
    await rm(root, { recursive: true, force: true });
  }
});

test("a generated local entry falls back to embedded conventions before tooling is installed", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-discovery-uninstalled-"));
  try {
    await mkdir(join(root, "spin/amber"), { recursive: true });
    await writeFile(join(root, "spin/amber/tokens.json"), JSON.stringify(AMBER));
    await writeFile(
      join(root, "spin/manifest.gen.ts"),
      `// Generated by Spin. Do not edit.\nexport default { root: import.meta.dirname, brands: {}, specifierPrefix: "@acme/orbit" };\n`,
    );
    await writeFile(
      join(root, "spin/index.ts"),
      `import { createDesignSystem } from "@spinjs/dev/design-system";\nimport manifest from "./manifest.gen.ts";\nexport default createDesignSystem(manifest);\n`,
    );
    const loaded = await loadSpinIntegration(root);
    deepStrictEqual(loaded.source, "embedded");
    deepStrictEqual(loaded.integration.brand, "amber");
    assert(Object.hasOwn(loaded.integration.themes, "amber"));
  } finally {
    clearIntegrationCache(root);
    await rm(root, { recursive: true, force: true });
  }
});

test("an ordinary helper beside a generated manifest is never executed and spin.ts keeps precedence", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-discovery-helper-"));
  try {
    await mkdir(join(root, "spin/amber"), { recursive: true });
    await writeFile(join(root, "spin/amber/tokens.json"), JSON.stringify(AMBER));
    await writeFile(
      join(root, "spin/manifest.gen.ts"),
      `// Generated by Spin. Do not edit.\nexport default { root: import.meta.dirname, brands: {} };\n`,
    );
    await writeFile(
      join(root, "spin/index.ts"),
      `throw new Error("ordinary helper must not execute during inspection");\n`,
    );
    const embedded = await loadSpinIntegration(root);
    deepStrictEqual(embedded.source, "embedded");
    assert(Object.hasOwn(embedded.integration.themes, "amber"));

    await writeFile(
      join(root, "spin.ts"),
      `export default { themes: { amber: {} }, brand: "amber" };\n`,
    );
    const manual = await loadSpinIntegration(root);
    deepStrictEqual(manual.source, "module");
    deepStrictEqual(manual.file, join(root, "spin.ts"));
    deepStrictEqual(manual.integration.brand, "amber");
  } finally {
    clearIntegrationCache(root);
    await rm(root, { recursive: true, force: true });
  }
});

test("brand, manifest, and entry edits invalidate cached local-entry integrations", async () => {
  const root = await packageFixture();
  try {
    const first = await loadSpinIntegration(root);
    deepStrictEqual(Object.keys(first.integration.themes).sort(), ["amber", "zebra"]);

    const amberTokens = join(root, "spin/amber/tokens.json");
    await writeFile(
      amberTokens,
      JSON.stringify({
        ...AMBER,
        color: { primary: { $value: "#b91c1c" } },
      }),
    );
    const future = new Date(Date.now() + 5000);
    await utimes(amberTokens, future, future);
    const editedBrand = await loadSpinIntegration(root);
    deepStrictEqual(
      (
        (editedBrand.integration.themes.amber?.["color"] as
          | Record<string, unknown>
          | undefined)?.["primary"] as { $value?: unknown } | undefined
      )?.["$value"],
      "#b91c1c",
    );

    const manifest = join(root, "spin/manifest.gen.ts");
    const manifestText = await import("node:fs/promises").then((fs) =>
      fs.readFile(manifest, "utf8"),
    );
    await writeFile(
      manifest,
      manifestText.replace(`import zebra_tokens from "./zebra/tokens.json" with { type: "json" };\n`, "").replace(
        `    "zebra": zebra_tokens,\n`,
        "",
      ),
    );
    await utimes(manifest, future, future);
    const editedManifest = await loadSpinIntegration(root);
    deepStrictEqual(Object.keys(editedManifest.integration.themes), ["amber"]);

    const index = join(root, "spin/index.ts");
    await writeFile(
      index,
      `import { createDesignSystem } from "@spinjs/dev/design-system";
import manifest from "./manifest.gen.ts";

export default createDesignSystem(manifest, { prefix: "changed" });
`,
    );
    await utimes(index, future, future);
    const editedEntry = await loadSpinIntegration(root);
    deepStrictEqual(editedEntry.integration.prefix, "changed");
  } finally {
    clearIntegrationCache(root);
    await rm(root, { recursive: true, force: true });
  }
});
