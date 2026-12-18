import { test } from "bun:test";
/**
 * The project's operations, over a real directory.
 *
 * Every test writes to a temp root and reads it back: the contract is what a
 * consumer observes — a file that is there, a document that reads as it was
 * written, a refusal that names its reason — so the tests are about the
 * disk, not about the code that reaches it.
 */

import assert, { deepStrictEqual } from "node:assert/strict";
import { mkdir, mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import {
  clearIntegrationCache,
  copyProjectPrimitive,
  copyTheme,
  currentProject,
  detectProject,
  initProject,
  isWired,
  listThemes,
  loadProjectBrand,
  loadSpinIntegration,
  prefixOf,
  projectService,
  readConfiguration,
  readIcon,
  readTheme,
  removeIcon,
  removeTheme,
  resolveProjectComponents,
  resolveProjectPrimitiveDirs,
  writeIcon,
  writeTheme,
} from "@spinjs/server/project";
import { demoPalettes, demoSpacings, parseTokens } from "@spinjs/theme";

/** A root nothing has been written to. */
async function root(): Promise<string> {
  return await mkdtemp(join(tmpdir(), "spin-project-"));
}

/** A root holding a themes directory and one brand. */
async function projectWith(name: string, text: string): Promise<string> {
  const dir = await root();
  await mkdir(join(dir, "spin", name), { recursive: true });
  await writeFile(join(dir, "spin", name, "tokens.json"), text, "utf8");
  return dir;
}

/** A root whose integration declares a brand theme in `spin.ts`. */
async function projectWithBrand(): Promise<string> {
  const dir = await root();
  await mkdir(join(dir, "spin"));
  await writeFile(
    join(dir, "spin.ts"),
    `export default { themes: { halide: { color: { primary: { $value: "#123456" } } } }, brand: "halide" };\n`,
    "utf8",
  );
  return dir;
}

test("a root with themes and a wired config is a spin project", async () => {
  const dir = await root();
  await mkdir(join(dir, "spin"));
  await mkdir(join(dir, "spin", "acme"));
  await writeFile(join(dir, "spin", "acme", "tokens.json"), "{}", "utf8");
  await writeFile(
    join(dir, "vite.config.ts"),
    'import { spin } from "@spinjs/dev/plugin";\nspin.vite();',
    "utf8",
  );

  const report = await detectProject(dir);
  deepStrictEqual(report.root, dir);
  deepStrictEqual(report.spin, true);
  deepStrictEqual(report.uno, true);
  deepStrictEqual(report.wired, true);
  deepStrictEqual(report.themes, ["acme"]);
});

test("a directory that holds no project reports itself as none", async () => {
  const report = await detectProject(await root());
  deepStrictEqual(report.spin, false);
  deepStrictEqual(report.uno, false);
  deepStrictEqual(report.wired, false);
  deepStrictEqual(report.themes, []);
});

test("a config that does not name spin is not wired", async () => {
  const dir = await root();
  await mkdir(join(dir, "spin"));
  await writeFile(
    join(dir, "vite.config.ts"),
    'import { defineConfig } from "vite";',
    "utf8",
  );

  const report = await detectProject(dir);
  deepStrictEqual(report.uno, true);
  deepStrictEqual(report.wired, false);
});

test("init makes a project: themes, a theme, and a wired config", async () => {
  const dir = await root();
  const binDir = join(dir, "node_modules", ".bin");
  await mkdir(binDir, { recursive: true });
  const bin = join(binDir, "spin");
  await writeFile(bin, "#!/bin/sh\n", "utf8");
  await (await import("node:fs/promises")).chmod(bin, 0o755);

  const made = await initProject({
    root: dir,
    name: "acme",
    language: "minimal",
    bundler: "vite",
  });
  deepStrictEqual(made.error, null);

  const report = await detectProject(dir);
  deepStrictEqual(report.spin, true);
  deepStrictEqual(report.uno, true);
  deepStrictEqual(report.wired, true);
  deepStrictEqual(report.themes, ["acme"]);

  // The config it wrote is one that applies spin — that is what "wired"
  // means, and the init test is where it is proven.
  const config = await readFile(join(dir, "vite.config.ts"), "utf8");
  deepStrictEqual(isWired(config), true);
  deepStrictEqual(config.includes("spin.vite()"), true);

  const writtenTheme = JSON.parse(await readFile(join(dir, "spin", "acme", "tokens.json"), "utf8")) as {
    modes?: unknown;
    $extends?: unknown;
    $extensions?: { spin?: { fonts?: readonly { family?: string }[] } };
  };
  deepStrictEqual(writtenTheme.modes, ["light", "dark"]);
  deepStrictEqual(writtenTheme.$extends, "minimal");
  deepStrictEqual(writtenTheme.$extensions, undefined);

  const mcpConfig = JSON.parse(await readFile(join(dir, ".mcp.json"), "utf8")) as {
    mcpServers?: { spin?: { command?: string; args?: readonly string[] } };
  };
  deepStrictEqual(mcpConfig.mcpServers?.spin, {
    command: join(dir, "node_modules", ".bin", "spin"),
    args: ["mcp"],
  });
});

test("init with vendor:true writes the full design language text", async () => {
  const dir = await root();
  const made = await initProject({
    root: dir,
    name: "acme",
    language: "minimal",
    vendor: true,
  });
  deepStrictEqual(made.error, null);
  const writtenTheme = JSON.parse(await readFile(join(dir, "spin", "acme", "tokens.json"), "utf8")) as {
    $extends?: unknown;
    $extensions?: { spin?: { fonts?: readonly { family?: string }[] } };
  };
  deepStrictEqual(writtenTheme.$extends, undefined);
  deepStrictEqual(writtenTheme.$extensions?.spin?.fonts?.[0]?.family, "Bricolage Grotesque");
});
test("init refuses a root it cannot make a project in", async () => {
  const dir = await root();
  await writeFile(join(dir, "occupied"), "not a directory", "utf8");

  const made = await initProject({
    root: join(dir, "occupied", "under"),
    name: "acme",
    language: "minimal",
  });
  assert(made.error !== null, "a refused init says why");
});

test("a project holds its own themes beside the brand it has not forked", async () => {
  const dir = await projectWithBrand();
  await mkdir(join(dir, "spin", "acme"));
  await writeFile(join(dir, "spin", "acme", "tokens.json"), '{"own":true}', "utf8");

  const listed = await listThemes(dir);
  const own = listed.filter((theme) => theme.file !== null);
  deepStrictEqual(own.map((theme) => theme.name), ["acme"]);
  deepStrictEqual(own[0]?.file, join("spin", "acme", "tokens.json"));
  deepStrictEqual(own[0]?.text, '{"own":true}');

  const brand = listed.filter((theme) => theme.file === null);
  deepStrictEqual(brand.map((theme) => theme.name), ["halide"]);
});

test("a project without a brand lists only its own files", async () => {
  const dir = await projectWith("acme", '{"own":true}');

  const listed = await listThemes(dir);
  deepStrictEqual(listed.map((theme) => theme.name), ["acme"]);
});

test("a forked brand theme replaces the brand theme it forked", async () => {
  const dir = await projectWithBrand();
  await mkdir(join(dir, "spin", "halide"));
  await writeFile(join(dir, "spin", "halide", "tokens.json"), '{"forked":true}', "utf8");

  const listed = await listThemes(dir);
  const halide = listed.filter((theme) => theme.name === "halide");
  deepStrictEqual(halide.length, 1);
  deepStrictEqual(halide[0]?.file, join("spin", "halide", "tokens.json"));
  deepStrictEqual(halide[0]?.text, '{"forked":true}');
});

test("a theme reads back exactly as it was written", async () => {
  const dir = await root();
  const text = '{\n  "color": { "primary": { "$value": "#1e40af" } }\n}\n';

  const written = await writeTheme(dir, "acme", text);
  deepStrictEqual(written.error, null);

  const read = await readTheme(dir, "acme");
  deepStrictEqual(read.text, text);
});

test("a write creates the themes directory the project did not have", async () => {
  const dir = await root();

  const written = await writeTheme(dir, "acme", "{}");
  deepStrictEqual(written.error, null);

  const listed = await listThemes(dir);
  deepStrictEqual(
    listed.filter((theme) => theme.file !== null).map((theme) => theme.name),
    ["acme"],
  );
});

test("a theme the project has not forked reads as the brand", async () => {
  const dir = await projectWithBrand();

  const read = await readTheme(dir, "halide");
  const document = JSON.parse(read.text ?? "{}") as Record<string, unknown>;
  assert(document["color"] !== undefined, "the brand reads as a document");
});

test("a theme that is neither a file nor brand reads as nothing", async () => {
  const read = await readTheme(await root(), "absent");
  deepStrictEqual(read.text, null);
});

test("a copy of a project's file is byte for byte", async () => {
  const dir = await projectWith("acme", '{"own":true}');

  const copied = await copyTheme(dir, "acme", "fork");
  deepStrictEqual(copied.error, null);

  const read = await readTheme(dir, "fork");
  deepStrictEqual(read.text, '{"own":true}');
});

test("a copy of a brand theme writes the brand's document", async () => {
  const dir = await projectWithBrand();

  const copied = await copyTheme(dir, "halide", "fork");
  deepStrictEqual(copied.error, null);

  const forked = await readTheme(dir, "fork");
  const brand = await readTheme(dir, "halide");
  deepStrictEqual(forked.text, brand.text);
});

test("a copy refuses a name that is taken", async () => {
  const dir = await projectWith("acme", '{"own":true}');

  const copied = await copyTheme(dir, "acme", "acme");
  deepStrictEqual(copied.error, "a theme named acme already exists");
});

test("a copy refuses a source that is neither a file nor brand", async () => {
  const copied = await copyTheme(await root(), "absent", "fork");
  deepStrictEqual(copied.error, "no theme named absent");
});

test("a remove takes the theme away", async () => {
  const dir = await projectWith("acme", '{"own":true}');

  const removed = await removeTheme(dir, "acme");
  deepStrictEqual(removed.error, null);

  const read = await readTheme(dir, "acme");
  deepStrictEqual(read.text, null);
});

test("a remove preserves a theme directory with foreign files", async () => {
  const dir = await projectWith("acme", '{"own":true}');
  const foreign = join(dir, "spin", "acme", "notes.txt");
  await writeFile(foreign, "author notes\n", "utf8");
  const removed = await removeTheme(dir, "acme");
  assert(
    removed.error !== null && removed.error.includes("notes.txt"),
    `the refusal names the foreign file: ${removed.error}`,
  );
  deepStrictEqual(await readFile(foreign, "utf8"), "author notes\n");
  deepStrictEqual(await readFile(join(dir, "spin", "acme", "tokens.json"), "utf8"), '{"own":true}');
});

test("a remove of a theme that is not there is refused", async () => {
  const removed = await removeTheme(await root(), "absent");
  assert(removed.error !== null, "a refused remove says why");
});

test("a write to a brand-only theme is refused", async () => {
  const dir = await projectWithBrand();

  const written = await writeTheme(dir, "halide", "{}");
  deepStrictEqual(
    written.error,
    "Brand theme 'halide' is read-only here; save as a local theme to fork it.",
  );
});

test("a remove of a brand-only theme is refused", async () => {
  const dir = await projectWithBrand();

  const removed = await removeTheme(dir, "halide");
  deepStrictEqual(
    removed.error,
    "Brand theme 'halide' is read-only here; save as a local theme to fork it.",
  );
});

test("a forked brand theme writes like any local file", async () => {
  const dir = await projectWithBrand();
  await mkdir(join(dir, "spin", "halide"));
  await writeFile(join(dir, "spin", "halide", "tokens.json"), '{"forked":true}', "utf8");

  const written = await writeTheme(dir, "halide", '{"edited":true}');
  deepStrictEqual(written.error, null);
  deepStrictEqual((await readTheme(dir, "halide")).text, '{"edited":true}');
});

test("an integration theme reads as the integration serves it", async () => {
  const dir = await projectWithBrand();

  const listed = await listThemes(dir);
  deepStrictEqual(listed.map((theme) => theme.name), ["halide"]);
  deepStrictEqual(listed[0]?.file, null);
  deepStrictEqual(listed[0]?.origin, "brand");
  const read = await readTheme(dir, "halide");
  deepStrictEqual(read.text, listed[0]?.text);
});

test("an operation about one root leaves another root alone", async () => {
  const mine = await projectWith("acme", '{"mine":true}');
  const yours = await projectWith("acme", '{"yours":true}');

  await writeTheme(mine, "fresh", "{}");

  const theirs = await readTheme(yours, "acme");
  deepStrictEqual(theirs.text, '{"yours":true}');
  const theirListed = await listThemes(yours);
  deepStrictEqual(
    theirListed.filter((theme) => theme.file !== null).map((t) => t.name),
    ["acme"],
  );
});

test("the project in hand reads the same as the project named", async () => {
  const dir = await projectWith("acme", '{"own":true}');

  const named = await detectProject(dir);
  const current = await currentProject(dir);
  deepStrictEqual(current, named);
});

test("the root a report names is the root it examined", async () => {
  const dir = await root();
  const report = await detectProject(dir);
  deepStrictEqual(report.root, dir);
});

test("a project keeps no state between calls", async () => {
  const dir = await root();
  await writeTheme(dir, "acme", "{}");

  // The same root, read twice: the second read sees the first read's world.
  const first = await detectProject(dir);
  const second = await detectProject(dir);
  deepStrictEqual(second.themes, first.themes);
  deepStrictEqual(second.themes, ["acme"]);
});

test("a root that is not there holds no themes of its own", async () => {
  const dir = join(await root(), "never-made");

  const listed = await listThemes(dir);
  deepStrictEqual(
    listed.filter((theme) => theme.file !== null),
    [],
  );
  const report = await detectProject(dir);
  deepStrictEqual(report.spin, false);
});

test("init codemods an existing unwired vite.config.ts in place", async () => {
  const dir = await root();
  await writeFile(
    join(dir, "vite.config.ts"),
    'import { defineConfig } from "vite";\nimport solid from "vite-plugin-solid";\n\nexport default defineConfig({\n  plugins: [solid()],\n});\n',
    "utf8",
  );

  const made = await initProject({
    root: dir,
    name: "acme",
    language: "minimal",
  });
  deepStrictEqual(made.error, null);

  const config = await readFile(join(dir, "vite.config.ts"), "utf8");
  deepStrictEqual(isWired(config), true);
  deepStrictEqual(config.includes("solid()"), true);
  deepStrictEqual(config.includes("spin.vite()"), true);
});

test("init codemods an existing vite.config.js without a plugins array in place", async () => {
  const dir = await root();
  await writeFile(
    join(dir, "vite.config.js"),
    'import { defineConfig } from "vite";\n\nexport default defineConfig({\n  server: { port: 3000 },\n});\n',
    "utf8",
  );

  const made = await initProject({
    root: dir,
    name: "acme",
    language: "minimal",
  });
  deepStrictEqual(made.error, null);

  const config = await readFile(join(dir, "vite.config.js"), "utf8");
  deepStrictEqual(isWired(config), true);
  deepStrictEqual(config.includes("server: { port: 3000 }"), true);
  deepStrictEqual((await detectProject(dir)).wired, true);
});

test("init writes the directories it was asked for", async () => {
  const dir = await root();

  const made = await initProject({
    root: dir,
    name: "acme",
    language: "minimal",
    bundler: "vite",
    themesDir: "design/themes",
    componentsDir: "src/ui",
    prefix: "coffee",
  });
  deepStrictEqual(made.error, null);
  const tokens = await readFile(join(dir, "design", "themes", "acme", "tokens.json"), "utf8");
  assert(tokens.length > 0, "the brand is written where init was asked");
  const styles = await readFile(join(dir, "design", "themes", "styles.css"), "utf8");
  assert(styles.length > 0, "the stylesheet manifest is written there too");
  const config = await readFile(join(dir, "vite.config.ts"), "utf8");
  deepStrictEqual(isWired(config), true);
});

test("configuration resolves from the integration and local conventions", async () => {
  const dir = await root();
  deepStrictEqual(await readConfiguration(dir), {
    themesDir: "spin",
    componentsDir: "spin/components",
    prefix: null,
  });

  await writeFile(
    join(dir, "spin.ts"),
    `export default { themes: {}, prefix: "coffee", componentsDir: "src/ui" };\n`,
    "utf8",
  );
  deepStrictEqual(await readConfiguration(dir), {
    themesDir: "spin",
    componentsDir: "src/ui",
    prefix: "coffee",
  });
});
test("a listed theme names where it is served from", async () => {
  const dir = await projectWithBrand();
  await mkdir(join(dir, "spin", "acme"));
  await writeFile(join(dir, "spin", "acme", "tokens.json"), '{"own":true}', "utf8");

  const listed = await listThemes(dir);
  const byName = Object.fromEntries(listed.map((theme) => [theme.name, theme.origin]));
  deepStrictEqual(byName, { acme: "local", halide: "brand" });
});

test("an integration theme lists with the brand origin", async () => {
  const dir = await projectWithBrand();

  const listed = await listThemes(dir);
  deepStrictEqual(listed.map((theme) => [theme.name, theme.origin]), [["halide", "brand"]]);
});

test("a brand directory composes its layers over its design language", async () => {
  const dir = await root();
  const brand = join(dir, "spin", "acme");
  await mkdir(join(brand, "themes"), { recursive: true });
  await writeFile(
    join(dir, "spin", "reference.json"),
    JSON.stringify({
      element: { h1: { type: { $type: "typography", $value: "{font.style.title}" } } },
    }),
  );
  await writeFile(
    join(brand, "tokens.json"),
    JSON.stringify({
      $extends: "minimal",
      modes: ["light", "dark"],
      radius: { control: { $type: "dimension", $value: "0px" } },
    }),
  );
  await writeFile(
    join(brand, "themes", "compact.spacing.json"),
    JSON.stringify({ spacing: { $type: "dimension", 4: { $value: "0.875rem" } } }),
  );

  const facets = await loadProjectBrand(dir);
  deepStrictEqual(Object.keys(facets.themes), ["acme"]);
  const parsed = parseTokens(facets.themes["acme"] as Record<string, unknown>);
  assert(parsed.ok, `brand must parse: ${!parsed.ok ? parsed.error : ""}`);
  if (!parsed.ok) return;
  const at = (path: string): unknown => {
    const leaves: { path: string[]; value: unknown }[] = [];
    const walk = (nodes: typeof parsed.tree): void => {
      for (const node of nodes) {
        if (node.kind === "token") leaves.push(node);
        else walk(node.children);
      }
    };
    walk(parsed.tree);
    return leaves.find((leaf) => leaf.path.join(".") === path)?.value;
  };
  // The layers land in order: the global reference, then the brand's own
  // tokens, over the language's voice.
  deepStrictEqual(at("element.h1.type.family"), "{font.style.title.family}");
  deepStrictEqual(at("radius.control"), "0px");
  deepStrictEqual(at("element.p.type.family"), "{font.style.body.family}");
  // The facet serves under its axis, validated on load.
  deepStrictEqual(Object.keys(facets.spacings), ["compact"]);
  const spacing = parseTokens(facets.spacings["compact"] as Record<string, unknown>);
  assert(spacing.ok, "facet must parse");

  const report = await detectProject(dir);
  deepStrictEqual(report.themes, ["acme"]);
});

test("a stray file the shape does not name is not served", async () => {
  const dir = await root();
  const brand = join(dir, "spin", "acme");
  await mkdir(brand, { recursive: true });
  await writeFile(
    join(brand, "tokens.json"),
    JSON.stringify({ $extends: "minimal", modes: ["light", "dark"] }),
  );
  await writeFile(join(dir, "spin", "legacy.json"), JSON.stringify({ color: {} }));
  await writeFile(join(brand, "elements.json"), JSON.stringify({ element: {} }));

  const facets = await loadProjectBrand(dir);
  deepStrictEqual(Object.keys(facets.themes), ["acme"]);
  const listed = await listThemes(dir);
  deepStrictEqual(listed.map((theme) => theme.name), ["acme"]);
});

test("a palette inherits the owning brand's foreground in each mode, on save and reload", async () => {
  const dir = await projectWith("first", JSON.stringify({ $extends: "minimal" }));
  try {
    const owner = join(dir, "spin", "festival");
    await mkdir(owner);
    await writeFile(join(owner, "tokens.json"), JSON.stringify({
      $extends: "minimal",
      modes: ["light", "dark"],
      color: {
        primary: { $type: "color", $value: "#301008" },
        "on-primary": { $type: "color", $value: "#ffffff" },
      },
    }));
    const darkFill = { color: { $type: "color", primary: { $value: "#782d15" } } };
    const paleAtNight = {
      color: { $type: "color", primary: { $value: "#782d15", $modes: { dark: "#ffd6c9" } } },
    };
    const save = (tokens: Record<string, unknown>) =>
      projectService.themes.createFacet(dir, "ticket", "festival", "palette", tokens);
    deepStrictEqual(await save(darkFill), { error: null });
    deepStrictEqual((await loadProjectBrand(dir)).palettes["ticket"], darkFill);
    assert.match((await save(paleAtNight)).error ?? "", /color\.on-primary: dark:/);
    deepStrictEqual((await loadProjectBrand(dir)).palettes["ticket"], darkFill);
    await writeFile(join(owner, "themes", "ticket.palette.json"), JSON.stringify(paleAtNight));
    await assert.rejects(loadProjectBrand(dir), /ticket\.palette\.json.*color\.on-primary: dark:/);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("a shared palette checks every brand, including overrides from reference.json", async () => {
  const dir = await projectWith("alpha", JSON.stringify({
    $extends: "minimal",
    color: { primary: { $value: "#ffffff" }, "on-primary": { $value: "#000000" } },
  }));
  try {
    const spin = join(dir, "spin");
    await writeFile(join(spin, "reference.json"), JSON.stringify({
      color: { "on-primary": { $type: "color", $value: "#ffffff" } },
    }));
    await mkdir(join(spin, "beta"));
    await writeFile(join(spin, "beta", "tokens.json"), JSON.stringify({ $extends: "minimal" }));
    await writeFile(join(spin, "shared.palette.json"), JSON.stringify({
      color: { $type: "color", primary: { $value: "#ffefde" } },
    }));
    await assert.rejects(loadProjectBrand(dir), /shared\.palette\.json.*beta.*color\.on-primary/);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("a brand spacing facet is judged against its owning brand", async () => {
  const dir = await projectWith("acme", JSON.stringify({
    $extends: "minimal",
    spacing: { $type: "dimension", 5: { $value: "1.1rem" } },
  }));
  try {
    const owner = join(dir, "spin", "acme");
    await mkdir(join(owner, "themes"), { recursive: true });
    const facet = { spacing: { $type: "dimension", 4: { $value: "1.2rem" } } };
    await writeFile(join(owner, "themes", "roomy.spacing.json"), JSON.stringify(facet));
    // 1.2rem sits between Minimal's 1rem and 1.25rem, but descends from the brand's 1.1rem step.
    await assert.rejects(loadProjectBrand(dir), /roomy\.spacing\.json.*acme.*spacing\.4/);

    await writeFile(join(owner, "tokens.json"), JSON.stringify({
      $extends: "minimal",
      spacing: { $type: "dimension", 5: { $value: "1.3rem" } },
    }));
    deepStrictEqual((await loadProjectBrand(dir)).spacings["roomy"], facet);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("a shared spacing facet checks every brand", async () => {
  const dir = await projectWith("alpha", JSON.stringify({ $extends: "minimal" }));
  try {
    const spin = join(dir, "spin");
    await mkdir(join(spin, "beta"));
    await writeFile(join(spin, "beta", "tokens.json"), JSON.stringify({
      $extends: "minimal",
      spacing: { $type: "dimension", 5: { $value: "1.1rem" } },
    }));
    const facet = { spacing: { $type: "dimension", 4: { $value: "1.2rem" } } };
    await writeFile(join(spin, "shared.spacing.json"), JSON.stringify(facet));
    await assert.rejects(loadProjectBrand(dir), /shared\.spacing\.json.*beta.*spacing\.4/);

    await writeFile(join(spin, "beta", "tokens.json"), JSON.stringify({ $extends: "minimal" }));
    deepStrictEqual((await loadProjectBrand(dir)).spacings["shared"], facet);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("createFacet writes facets under their brand and refreshes the manifest", async () => {
  const dir = await projectWith("acme", JSON.stringify({
    $extends: "minimal",
    modes: ["light", "dark"],
    color: {
      primary: { $type: "color", $value: "#301008" },
      "on-primary": { $type: "color", $value: "#ffffff" },
    },
    spacing: { $type: "dimension", 5: { $value: "1.3rem" } },
  }));
  try {
    const spin = join(dir, "spin");
    await writeFile(join(spin, "index.ts"), "export default {};\n");
    const spacing = { spacing: { $type: "dimension", 4: { $value: "1.2rem" } } };
    const palette = { color: { $type: "color", primary: { $value: "#782d15" } } };

    deepStrictEqual(
      await projectService.themes.createFacet(dir, "roomy", "acme", "spacing", spacing),
      { error: null },
    );
    deepStrictEqual(
      JSON.parse(await readFile(join(spin, "acme", "themes", "roomy.spacing.json"), "utf8")),
      spacing,
    );
    await assert.rejects(readFile(join(spin, "roomy.spacing.json")), { code: "ENOENT" });
    deepStrictEqual(
      await projectService.themes.createFacet(dir, "tint", "acme", "palette", palette),
      { error: null },
    );

    const manifest = await readFile(join(spin, "manifest.gen.ts"), "utf8");
    assert.match(manifest, /acme\/themes\/roomy\.spacing\.json/);
    assert.match(manifest, /acme\/themes\/tint\.palette\.json/);
    deepStrictEqual(
      Object.keys((await loadProjectBrand(dir)).spacings),
      ["roomy"],
    );

    // The owning brand's scale decides: 1.2rem would descend from its 1.1rem step.
    await writeFile(join(spin, "acme", "tokens.json"), JSON.stringify({
      $extends: "minimal",
      spacing: { $type: "dimension", 5: { $value: "1.1rem" } },
    }));
    const refused = await projectService.themes.createFacet(dir, "tight", "acme", "spacing", spacing);
    assert.match(refused.error ?? "", /tight\.spacing\.json.*spacing\.4/);
    await assert.rejects(readFile(join(spin, "acme", "themes", "tight.spacing.json")), { code: "ENOENT" });
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("a spacing facet for a brand-only theme is refused like a palette", async () => {
  const dir = await projectWithBrand();
  try {
    const result = await projectService.themes.createFacet(
      dir,
      "roomy",
      "halide",
      "spacing",
      { spacing: { $type: "dimension", 4: { $value: "1rem" } } },
    );
    assert.match(result.error ?? "", /read-only/);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("a brand facet carrying the wrong tokens is refused with its file", async () => {
  const dir = await root();
  const brand = join(dir, "spin", "acme");
  await mkdir(join(brand, "themes"), { recursive: true });
  await writeFile(
    join(brand, "tokens.json"),
    JSON.stringify({ $extends: "minimal", modes: ["light", "dark"] }),
  );
  await writeFile(
    join(brand, "themes", "nope.spacing.json"),
    JSON.stringify({ color: { $type: "color", primary: { $value: "#ff0000" } } }),
  );
  await assert.rejects(
    () => loadProjectBrand(dir),
    /nope\.spacing\.json/,
    "a spacing facet carrying color names its file",
  );
});


test("detectProject classifies embedded design systems vs external and built-in consumer apps", async () => {
  const localDs = await root();
  await mkdir(join(localDs, "spin", "acme"), { recursive: true });
  await writeFile(join(localDs, "package.json"), JSON.stringify({ name: "@acme/design" }), "utf8");
  await writeFile(
    join(localDs, "spin", "acme", "tokens.json"),
    JSON.stringify({ $extends: "minimal", modes: ["light", "dark"] }),
    "utf8",
  );
  const dsReport = await detectProject(localDs);
  deepStrictEqual(dsReport.topology?.role, "design-system");
  deepStrictEqual(dsReport.topology?.writable, true);
  deepStrictEqual(dsReport.topology?.designSystem?.name, "@acme/design");
  deepStrictEqual(dsReport.topology?.designSystem?.external, false);

  const consumer = await root();
  await writeFile(
    join(consumer, "spin.ts"),
    [
      `export default {`,
      `  themes: { acme: { $extends: "minimal", modes: ["light", "dark"] } },`,
      `  dsRoot: ${JSON.stringify(join(localDs, "spin"))},`,
      `  brand: "acme",`,
      `  utilities: ["layout", "spacing"],`,
      `  strictness: "strict",`,
      `  include: ["src/**", "!src/legacy/**"],`,
      `};`,
      ``,
    ].join("\n"),
    "utf8",
  );
  const appReport = await detectProject(consumer);
  deepStrictEqual(appReport.spin, true);
  deepStrictEqual(appReport.topology?.role, "consumer");
  deepStrictEqual(appReport.topology?.writable, false);
  deepStrictEqual(appReport.topology?.integrationFile, "spin.ts");
  deepStrictEqual(appReport.topology?.designSystem?.name, "@acme/design");
  deepStrictEqual(appReport.topology?.designSystem?.external, true);
  deepStrictEqual(appReport.topology?.policy, {
    brand: "acme",
    utilities: ["layout", "spacing"],
    strictness: "strict",
    include: ["src/**", "!src/legacy/**"],
  });

  const builtinStarter = await root();
  await writeFile(
    join(builtinStarter, "spin.ts"),
    `export default { themes: { minimal: { $extends: "minimal", modes: ["light", "dark"] } }, brand: "minimal" };\n`,
    "utf8",
  );
  const builtinReport = await detectProject(builtinStarter);
  deepStrictEqual(builtinReport.spin, true);
  deepStrictEqual(builtinReport.topology?.role, "design-system");
  deepStrictEqual(builtinReport.topology?.writable, true);
  deepStrictEqual(builtinReport.topology?.designSystem?.name, "@spinjs/dev/design-system");
  deepStrictEqual(builtinReport.topology?.designSystem?.external, false);
});

interface DiscoveryWorkspace {
  readonly workspace: string;
  readonly pkg: string;
  readonly app: string;
}

async function discoveryWorkspace(): Promise<DiscoveryWorkspace> {
  const workspace = await mkdtemp(join(import.meta.dir, ".tmp-service-discovery-"));
  const pkg = join(workspace, "packages/orbit");
  const app = join(workspace, "apps/site");
  await mkdir(join(pkg, "spin/amber/themes"), { recursive: true });
  await mkdir(join(pkg, "spin/zebra"), { recursive: true });
  await mkdir(join(pkg, "spin/components/notice"), { recursive: true });
  await mkdir(join(pkg, "spin/primitives"), { recursive: true });
  await mkdir(join(app, "src"), { recursive: true });
  await writeFile(
    join(workspace, "package.json"),
    JSON.stringify({ name: "workspace", private: true, workspaces: ["packages/*", "apps/*"] }),
  );
  await mkdir(join(workspace, "node_modules/@acme"), { recursive: true });
  await symlink(pkg, join(workspace, "node_modules/@acme/orbit"), "dir");
  await symlink(
    resolve(import.meta.dir, "../../../node_modules/@spinjs"),
    join(workspace, "node_modules/@spinjs"),
    "dir",
  );
  await writeFile(
    join(pkg, "package.json"),
    JSON.stringify({
      name: "@acme/orbit",
      version: "0.1.0",
      type: "module",
      exports: { ".": { types: "./index.d.ts", default: "./index.js" } },
    }),
  );
  await writeFile(
    join(pkg, "spin/amber/tokens.json"),
    JSON.stringify({
      $extends: "minimal",
      modes: ["light", "dark"],
      color: { primary: { $value: "#0f766e" } },
    }),
  );
  await writeFile(
    join(pkg, "spin/amber/brand.json"),
    JSON.stringify({ name: "amber", icons: { collection: "lucide" } }),
  );
  await writeFile(
    join(pkg, "spin/amber/themes/ocean.palette.json"),
    JSON.stringify(demoPalettes["aurora"]),
  );
  await writeFile(
    join(pkg, "spin/amber/themes/tight.spacing.json"),
    JSON.stringify(demoSpacings["compact"]),
  );
  await writeFile(
    join(pkg, "spin/zebra/tokens.json"),
    JSON.stringify({
      $extends: "minimal",
      modes: ["light", "dark"],
      color: { primary: { $value: "#7c3aed" } },
    }),
  );
  await writeFile(
    join(pkg, "spin/zebra/brand.json"),
    JSON.stringify({ name: "zebra" }),
  );
  await writeFile(join(pkg, "spin/styles.css"), "/* orbit styles */\n");
  await writeFile(
    join(pkg, "spin/components/notice/note.spin"),
    '<button type="button">Orbit note</button>\n',
  );
  await writeFile(
    join(pkg, "spin/primitives/index.ts"),
    'export { button } from "@spinjs/spin/primitives";\n',
  );
  await writeFile(
    join(pkg, "spin/manifest.gen.ts"),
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
    join(pkg, "spin/manifest.gen.js"),
    `import amber_tokens from "./amber/tokens.json" with { type: "json" };
import amber_ocean_palette from "./amber/themes/ocean.palette.json" with { type: "json" };
import amber_tight_spacing from "./amber/themes/tight.spacing.json" with { type: "json" };
import zebra_tokens from "./zebra/tokens.json" with { type: "json" };

export default {
  root: import.meta.dirname,
  brands: {
    "amber": amber_tokens,
    "zebra": zebra_tokens,
  },
  palettes: {
    "ocean": amber_ocean_palette,
  },
  spacings: {
    "tight": amber_tight_spacing,
  },
  icons: { collection: "lucide" },
  specifierPrefix: "@acme/orbit",
  stylesFile: "./styles.css",
  componentsDirs: ["./components"],
  primitivesDirs: ["./primitives"],
};
`,
  );
  await writeFile(
    join(pkg, "spin/index.ts"),
    `import { createDesignSystem } from "@spinjs/dev/design-system";
import manifest from "./manifest.gen.ts";

export default createDesignSystem(manifest, { prefix: "nebula" });
`,
  );
  await writeFile(
    join(pkg, "index.js"),
    `import { createDesignSystem } from "@spinjs/dev/design-system";
import manifest from "./spin/manifest.gen.js";

export default createDesignSystem(manifest, { prefix: "nebula" });
`,
  );
  await writeFile(
    join(app, "package.json"),
    JSON.stringify({ name: "@acme/site", private: true, type: "module" }),
  );
  await writeFile(
    join(app, "spin.ts"),
    `import designSystem from "@acme/orbit";

export default designSystem({
  brand: "zebra",
  utilities: ["layout", "spacing"],
  include: ["src/**"],
});
`,
  );
  return { workspace, pkg, app };
}

test("a local design-system entry is an authoring topology with owned writes and all brands", async () => {
  const { workspace, pkg } = await discoveryWorkspace();
  try {
    const report = await detectProject(pkg);
    deepStrictEqual(report.topology?.role, "design-system");
    deepStrictEqual(report.topology?.writable, true);
    deepStrictEqual(report.topology?.integrationFile, "spin/index.ts");
    deepStrictEqual(report.topology?.designSystem, {
      name: "@acme/orbit",
      root: join(pkg, "spin"),
      external: false,
    });
    deepStrictEqual(report.topology?.policy, { prefix: "nebula" });
    deepStrictEqual(report.themes, ["amber", "zebra"]);

    const loaded = await loadSpinIntegration(pkg);
    deepStrictEqual(loaded.integration.brand, undefined);
    deepStrictEqual(Object.keys(loaded.integration.themes).sort(), ["amber", "zebra"]);
    deepStrictEqual(await prefixOf(pkg), "nebula");
    const components = await resolveProjectComponents(pkg);
    deepStrictEqual(components.map((entry) => entry.tag), ["nebula-notice-note"]);
    const facets = await projectService.themes.facets(pkg);
    deepStrictEqual(
      facets.map((entry) => [entry.name, entry.kind]),
      [["ocean", "palette"], ["tight", "spacing"]],
    );

    const edited = await writeTheme(
      pkg,
      "zebra",
      JSON.stringify({
        $extends: "minimal",
        modes: ["light", "dark"],
        color: { primary: { $value: "#b91c1c" } },
      }),
    );
    deepStrictEqual(edited.error, null);
    const reread = await loadSpinIntegration(pkg);
    deepStrictEqual(
      (
        (reread.integration.themes.zebra?.["color"] as
          | Record<string, unknown>
          | undefined)?.["primary"] as { $value?: unknown } | undefined
      )?.["$value"],
      "#b91c1c",
    );
  } finally {
    clearIntegrationCache(pkg);
    await rm(workspace, { recursive: true, force: true });
  }
});

test("a consumer selecting one brand respects selection and cannot write back into the package", async () => {
  const { workspace, pkg, app } = await discoveryWorkspace();
  try {
    const loaded = await loadSpinIntegration(app);
    deepStrictEqual(loaded.file, join(app, "spin.ts"));
    deepStrictEqual(loaded.integration.brand, "zebra");
    deepStrictEqual(Object.keys(loaded.integration.themes), ["zebra"]);
    deepStrictEqual(loaded.integration.prefix, "nebula");
    deepStrictEqual(loaded.integration.specifierPrefix, "@acme/orbit");
    deepStrictEqual(loaded.integration.dsRoot, join(pkg, "spin"));
    deepStrictEqual(loaded.integration.stylesFile, join(pkg, "spin/styles.css"));
    deepStrictEqual(loaded.integration.componentsDirs, [join(pkg, "spin/components")]);
    deepStrictEqual(loaded.integration.primitivesDirs, [join(pkg, "spin/primitives")]);
    deepStrictEqual(loaded.integration.icons, { collection: "lucide" });

    const report = await detectProject(app);
    deepStrictEqual(report.topology?.role, "consumer");
    deepStrictEqual(report.topology?.writable, false);
    deepStrictEqual(report.topology?.integrationFile, "spin.ts");
    deepStrictEqual(report.topology?.designSystem, {
      name: "@acme/orbit",
      root: join(pkg, "spin"),
      external: true,
    });
    deepStrictEqual(report.topology?.policy, {
      brand: "zebra",
      utilities: ["layout", "spacing"],
      include: ["src/**"],
      prefix: "nebula",
    });

    const listed = await listThemes(app);
    deepStrictEqual(listed.map((entry) => [entry.name, entry.origin, entry.file]), [
      ["zebra", "brand", null],
    ]);
    const facets = await projectService.themes.facets(app);
    deepStrictEqual(facets.map((entry) => [entry.name, entry.kind]), [
      ["ocean", "palette"],
      ["tight", "spacing"],
    ]);
    deepStrictEqual(await prefixOf(app), "nebula");
    const components = await resolveProjectComponents(app);
    deepStrictEqual(components.map((entry) => entry.tag), ["nebula-notice-note"]);
    const brand = await projectService.brand.get(app, "zebra");
    assert(brand.valid, JSON.stringify(brand.issues));
    deepStrictEqual(brand.name, "zebra");
    const created = await projectService.brand.create({ root: app, name: "fork" });
    assert.match(created.error ?? "", /@acme\/orbit/);

    const zebraFile = join(pkg, "spin/zebra/tokens.json");
    const before = await readFile(zebraFile, "utf8");
    const write = await writeTheme(app, "zebra", '{"color":{"primary":{"$value":"#000000"}}}');
    assert.match(write.error ?? "", /@acme\/orbit|\.\.\/\.\.\/|packages[\\/]orbit/);
    const copy = await copyTheme(app, "zebra", "fork");
    assert.match(copy.error ?? "", /@acme\/orbit|\.\.\/\.\.\/|packages[\\/]orbit/);
    const remove = await removeTheme(app, "zebra");
    assert.match(remove.error ?? "", /@acme\/orbit|\.\.\/\.\.\/|packages[\\/]orbit/);
    deepStrictEqual(await readFile(zebraFile, "utf8"), before);
    const owner = await loadSpinIntegration(pkg);
    deepStrictEqual(
      (
        (owner.integration.themes.zebra?.["color"] as
          | Record<string, unknown>
          | undefined)?.["primary"] as { $value?: unknown } | undefined
      )?.["$value"],
      "#7c3aed",
    );

    const iconMarkup =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M5 12h14"/></svg>';
    const ownerIcon = await writeIcon(pkg, "check", {
      markup: iconMarkup,
      attribution: { collection: "lucide", author: null, license: null },
    });
    deepStrictEqual(ownerIcon.error, null);
    const ownerIconRead = await readIcon(pkg, "check");
    assert(ownerIconRead.icon?.markup.includes("M5 12h14"));
    const consumerIconWrite = await writeIcon(app, "check", {
      markup: "<svg>consumer</svg>",
      attribution: { collection: "lucide", author: null, license: null },
    });
    assert.match(consumerIconWrite.error ?? "", /@acme\/orbit|packages[\\/]orbit/);
    const consumerIconRemove = await removeIcon(app, "check");
    assert.match(consumerIconRemove.error ?? "", /@acme\/orbit|packages[\\/]orbit/);
    const ownerIconPath = join(pkg, "spin/icons/check.json");
    const ownerIconBytes = await readFile(ownerIconPath, "utf8");
    assert(ownerIconBytes.includes("M5 12h14"));

    const primitiveSource =
      'export const button = { base: { display: "inline-flex" } };\n';
    const copied = await copyProjectPrimitive(app, "button", primitiveSource, {
      themesDir: "spin",
    });
    deepStrictEqual(copied.file, "spin/primitives/button.primitive.ts");
    const appPrimitivePath = join(app, copied.file);
    const appPrimitive = await readFile(appPrimitivePath, "utf8");
    assert(appPrimitive.includes('display: "inline-flex"'));
    const primitiveDirs = await resolveProjectPrimitiveDirs(app, "spin");
    deepStrictEqual(primitiveDirs, [
      join(pkg, "spin/primitives"),
      join(app, "spin/primitives"),
    ]);
    await assert.rejects(
      copyProjectPrimitive(app, "button", primitiveSource, { themesDir: "spin" }),
      /already exists at spin\/primitives\/button\.primitive\.ts/,
    );
    deepStrictEqual(await readFile(appPrimitivePath, "utf8"), appPrimitive);

    await writeFile(
      join(app, "spin.ts"),
      `import designSystem from "@acme/orbit";

export default designSystem({
  brand: "*",
  utilities: ["layout", "spacing"],
  include: ["src/**"],
});
`,
    );
    const all = await loadSpinIntegration(app);
    deepStrictEqual(all.integration.brand, undefined);
    deepStrictEqual(Object.keys(all.integration.themes).sort(), ["amber", "zebra"]);
    const allReport = await detectProject(app);
    deepStrictEqual(allReport.topology?.policy.brand, undefined);
    const allThemes = await listThemes(app);
    deepStrictEqual(
      allThemes.map((entry) => [entry.name, entry.origin]).sort(),
      [["amber", "brand"], ["zebra", "brand"]],
    );
  } finally {
    clearIntegrationCache(pkg);
    clearIntegrationCache(app);
    await rm(workspace, { recursive: true, force: true });
  }
});

test("init reports a manual .mcp.json step when no local spin executable exists", async () => {
  const dir = await root();
  const made = await initProject({
    root: dir,
    name: "acme",
    language: "minimal",
    bundler: "vite",
  });
  deepStrictEqual(made.error, null);
  await assert.rejects(readFile(join(dir, ".mcp.json"), "utf8"));
  assert(
    made.manual?.some((step) => step.includes(".mcp.json") && step.includes("spin")),
    `manual guidance names .mcp.json: ${JSON.stringify(made.manual)}`,
  );
});
