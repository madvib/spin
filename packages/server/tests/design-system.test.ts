import { mkdir, mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { test } from "bun:test";
import assert, { deepStrictEqual, equal, ok, throws } from "node:assert/strict";
import { demoPalettes, designLanguages, parseTokens } from "@spinjs/theme";
import spin from "@spinjs/dev/design-system";
import {
  createBrand,
  createDesignSystem,
  generateDesignSystemManifest,
  MANIFEST_GEN_FILENAME,
  resolveProjectDir,
  writeDesignSystemManifest,
  writeDesignSystemPackage,
} from "../src/project/index.ts";
import type { DesignSystemManifest } from "../src/project/index.ts";

const MINIMAL = designLanguages["minimal"]!;
const MATERIAL = designLanguages["material"]!;
const AURORA = demoPalettes["aurora"]!;
const BOTANICAL = demoPalettes["botanical"]!;

test("single-brand design system auto-selects its only brand", () => {
  const ds = createDesignSystem({ root: "/project/spin", brands: { acme: MINIMAL } });
  equal(ds.kind, "spin-design-system");
  const integration = ds();
  deepStrictEqual(Object.keys(integration.themes), ["acme"]);
  equal(integration.brand, "acme");
  equal(integration.dsRoot, "/project/spin");
});

test("multi-brand design system selects the requested brand or all brands", () => {
  const ds = createDesignSystem({
    root: "/project/spin",
    brands: { acme: MINIMAL, studio: MATERIAL },
  });
  deepStrictEqual(Object.keys(ds({ brand: "acme" }).themes), ["acme"]);
  equal(ds({ brand: "acme" }).brand, "acme");
  const studio = ds({
    brand: "studio",
    utilities: ["layout", "spacing"],
    strictness: "lenient",
    include: ["src/**", "!src/legacy/**"],
  });
  equal(studio.brand, "studio");
  deepStrictEqual(studio.utilities, ["layout", "spacing"]);
  equal(studio.strictness, "lenient");
  deepStrictEqual(studio.include, ["src/**", "!src/legacy/**"]);

  const all = ds({ brand: "*" });
  deepStrictEqual(Object.keys(all.themes).sort(), ["acme", "studio"]);
  equal(all.brand, undefined);
  deepStrictEqual(Object.keys(ds().themes).sort(), ["acme", "studio"]);
});

test("unknown brand throws with the available brands", () => {
  const ds = createDesignSystem({
    root: "/project/spin",
    brands: { acme: MINIMAL, studio: MATERIAL },
  });
  throws(
    // @ts-expect-error runtime guard for untyped JS callers passing an unknown brand
    () => ds({ brand: "ghost" }),
    /unknown brand "ghost" — available brands: acme, studio/,
  );
});

test("extends inherits brands, palettes, and directories", async () => {
  const parent = createDesignSystem({
    root: "/parent/spin",
    brands: { acme: MINIMAL, studio: MATERIAL },
    palettes: { aurora: AURORA },
    componentsDirs: ["components/base"],
    primitivesDirs: ["primitives/base"],
    stylesFile: "base.css",
  });
  const child = createDesignSystem(
    {
      root: "/child/spin",
      brands: { child: MINIMAL },
      palettes: { botanical: BOTANICAL },
      componentsDirs: ["components/child"],
      primitivesDirs: ["primitives/child"],
    },
    { extends: parent },
  );

  deepStrictEqual(Object.keys(child.brands).sort(), ["acme", "child", "studio"]);
  deepStrictEqual(Object.keys(child.palettes).sort(), ["aurora", "botanical"]);
  deepStrictEqual(child.componentsDirs, [
    "/parent/spin/components/base",
    "/child/spin/components/child",
  ]);
  deepStrictEqual(child.primitivesDirs, [
    "/parent/spin/primitives/base",
    "/child/spin/primitives/child",
  ]);
  equal(child.stylesFile, "/parent/spin/base.css");

  const integration = child({ brand: "*" });
  equal(integration.componentsDir, "/child/spin/components/child");
  equal(integration.primitivesDir, "/child/spin/primitives/child");
  equal(integration.dsRoot, "/child/spin");
  equal(integration.stylesFile, "/parent/spin/base.css");
  deepStrictEqual(
    (await resolveProjectDir("/consumer", integration.componentsDir!, "components")).path,
    "/child/spin/components/child",
  );
});

test("custom $extends brands resolve to documents parseTokens accepts", () => {
  const ds = createDesignSystem({
    root: "/project/spin",
    brands: {
      acme: {
        $extends: "minimal",
        color: { brand: { $type: "color", $value: "#112233" } },
      },
      child: {
        $extends: "acme",
        color: { accent: { $type: "color", $value: "#445566" } },
      },
    },
  });
  const integration = ds({ brand: "child" });
  deepStrictEqual(Object.keys(integration.themes).sort(), ["acme", "child"]);
  equal(integration.themes["child"]!["$extends"], "minimal");
  equal(parseTokens(integration.themes["child"]!).ok, true);
});

test("circular brand $extends chains are refused", () => {
  const ds = createDesignSystem({
    root: "/project/spin",
    brands: { a: { $extends: "b" }, b: { $extends: "a" } },
  });
  throws(() => ds({ brand: "a" }), /circular \$extends chain/);
});

test("generated manifest round-trips through createDesignSystem", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-ds-gen-"));
  const spinDir = join(root, "spin");
  try {
    await mkdir(join(spinDir, "acme/themes"), { recursive: true });
    await mkdir(join(spinDir, "components"), { recursive: true });
    await mkdir(join(spinDir, "primitives"), { recursive: true });
    await writeFile(join(spinDir, "acme/tokens.json"), JSON.stringify(MINIMAL));
    await writeFile(
      join(spinDir, "acme/brand.json"),
      JSON.stringify({ name: "acme", icons: { collection: "lucide" } }),
    );
    await writeFile(join(spinDir, "acme/themes/ocean.palette.json"), JSON.stringify(MINIMAL));
    await writeFile(join(spinDir, "acme/themes/compact.spacing.json"), JSON.stringify(MINIMAL));
    await writeFile(join(spinDir, "styles.css"), "/* generated */\n");

    const text = await generateDesignSystemManifest(spinDir);
    assert.match(text, /import acme_tokens from "\.\/acme\/tokens\.json" with \{ type: "json" \};/);
    ok(text.includes("root: import.meta.dirname"));
    ok(text.includes("} as const;"));
    equal(await generateDesignSystemManifest(spinDir), text);

    const file = await writeDesignSystemManifest(spinDir);
    equal(file, join(spinDir, MANIFEST_GEN_FILENAME));
    const firstStamp = (await stat(file)).mtimeMs;
    await writeDesignSystemManifest(spinDir);
    equal((await stat(file)).mtimeMs, firstStamp);

    // The generated file exists only after writeDesignSystemManifest runs.
    const loaded: unknown = await import(`${pathToFileURL(file).href}?v=${Date.now()}`);
    if (typeof loaded !== "object" || loaded === null || !("default" in loaded)) {
      throw new Error("generated manifest has no default export");
    }
    const exported: unknown = loaded.default;
    if (
      typeof exported !== "object" ||
      exported === null ||
      !("root" in exported) ||
      typeof exported.root !== "string" ||
      !("brands" in exported) ||
      typeof exported.brands !== "object" ||
      exported.brands === null
    ) {
      throw new Error("generated manifest is not a design system manifest");
    }
    // The generator emits this shape; runtime checks above guard the boundary.
    const generated = exported as DesignSystemManifest;
    const integration = createDesignSystem(generated)({ brand: "acme" });
    deepStrictEqual(Object.keys(integration.themes), ["acme"]);
    deepStrictEqual(Object.keys(integration.palettes ?? {}), ["ocean"]);
    deepStrictEqual(Object.keys(integration.spacings ?? {}), ["compact"]);
    deepStrictEqual(integration.icons, { collection: "lucide" });
    deepStrictEqual(integration.componentsDirs, [join(spinDir, "components")]);
    deepStrictEqual(integration.primitivesDirs, [join(spinDir, "primitives")]);
    equal(integration.stylesFile, join(spinDir, "styles.css"));
    equal(integration.dsRoot, spinDir);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("specifierPrefix flows from manifest and options into the integration", () => {
  const ds = createDesignSystem({
    root: "/project/spin",
    brands: { acme: MINIMAL },
    specifierPrefix: "@acme/ds",
  });
  equal(ds.specifierPrefix, "@acme/ds");
  equal(ds().specifierPrefix, "@acme/ds");

  const overridden = createDesignSystem(
    { root: "/project/spin", brands: { acme: MINIMAL }, specifierPrefix: "@acme/ds" },
    { specifierPrefix: "@other/ui" },
  );
  equal(overridden().specifierPrefix, "@other/ui");

  const bare = createDesignSystem({ root: "/project/spin", brands: { acme: MINIMAL } });
  equal(bare().specifierPrefix, undefined);
});

test("an invalid specifierPrefix throws", () => {
  throws(
    () =>
      createDesignSystem({
        root: "/project/spin",
        brands: { acme: MINIMAL },
        specifierPrefix: "@acme",
      }),
    /specifierPrefix/,
  );
  throws(
    () =>
      createDesignSystem({
        root: "/project/spin",
        brands: { acme: MINIMAL },
        specifierPrefix: "not a package name",
      }),
    /specifierPrefix/,
  );
});

test("generated manifest carries a requested specifierPrefix", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-ds-manifest-prefix-"));
  try {
    const spinDir = join(root, "spin");
    await mkdir(join(spinDir, "acme"), { recursive: true });
    await writeFile(join(spinDir, "acme", "tokens.json"), "{}");
    const text = await generateDesignSystemManifest(spinDir, "@acme/ds");
    ok(text.includes('specifierPrefix: "@acme/ds"'), "manifest names the prefix");
    const plain = await generateDesignSystemManifest(spinDir);
    ok(!plain.includes("specifierPrefix"), "no prefix line by default");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("package mode writes the DS package manifest beside the design system", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-ds-package-"));
  try {
    const spinDir = join(root, "spin");
    await mkdir(join(spinDir, "primitives"), { recursive: true });
    await writeFile(join(spinDir, "index.ts"), "export default {};\n");
    await writeFile(join(spinDir, "primitives", "index.ts"), "export {};\n");
    await writeFile(join(spinDir, "styles.css"), "");
    const target = await writeDesignSystemPackage(spinDir, "@acme/ds");
    equal(target, join(spinDir, "package.json"));
    const pkg = JSON.parse(await readFile(join(spinDir, "package.json"), "utf8")) as {
      name: string;
      exports: Record<string, string>;
    };
    equal(pkg.name, "@acme/ds");
    deepStrictEqual(pkg.exports, {
      ".": "./index.ts",
      "./primitives": "./primitives/index.ts",
      "./styles.css": "./styles.css",
    });
    // Regeneration without an argument keeps the declared name.
    await writeDesignSystemPackage(spinDir);
    const again = JSON.parse(await readFile(join(spinDir, "package.json"), "utf8")) as {
      name: string;
    };
    equal(again.name, "@acme/ds");
    // No declaration anywhere: nothing is written.
    const bare = join(root, "bare");
    await mkdir(bare, { recursive: true });
    equal(await writeDesignSystemPackage(bare), undefined);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("createBrand with a specifierPrefix declares package mode in the manifest", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-brand-prefix-"));
  try {
    const made = await createBrand({ root, name: "acme", specifierPrefix: "@acme/ds" });
    equal(made.error, null);
    const manifest = await readFile(join(root, "spin", MANIFEST_GEN_FILENAME), "utf8");
    ok(manifest.includes('specifierPrefix: "@acme/ds"'), "manifest declares the prefix");
    const pkg = JSON.parse(await readFile(join(root, "spin", "package.json"), "utf8")) as {
      name: string;
    };
    equal(pkg.name, "@acme/ds");
    const refused = await createBrand({
      root,
      name: "other",
      specifierPrefix: "not a package name",
    });
    ok(refused.error !== null, "an invalid prefix is refused, not written");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("built-in Spin design system selects shipped languages", () => {
  equal(spin.kind, "spin-design-system");
  equal(spin.root, "");
  const integration = spin({ brand: "editorial" });
  deepStrictEqual(Object.keys(integration.themes), ["editorial"]);
  equal(integration.brand, "editorial");
  ok(Object.keys(integration.palettes ?? {}).length > 0);
  ok(Object.keys(integration.spacings ?? {}).length > 0);
});
