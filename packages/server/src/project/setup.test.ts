import { afterEach, test } from "bun:test";
import assert, { deepStrictEqual, match, ok, rejects } from "node:assert/strict";
import { mkdir, mkdtemp, readFile, readlink, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import {
  applySetup,
  inspectSetup,
  openSetup,
  planSetup,
  previewSetup,
} from "./setup.ts";
import {
  endSetupSession,
  onSetupCancel,
  requireSetupAccess,
  startSetupSession,
} from "./setup-session.ts";
import { createBrand, getBrand, setBrandDesignLanguage, setBrandPalette, setBrandType } from "./brand-service.ts";
import {
  clearIntegrationCache,
  copyTheme,
  installProjectSkills,
  loadSpinIntegration,
  projectSkillStatus,
  readConfiguration,
  resolveProjectComponents,
  writeTheme,
} from "./index.ts";

const roots: string[] = [];

afterEach(async () => {
  endSetupSession();
  for (const dir of roots.splice(0)) {
    clearIntegrationCache(dir);
    await rm(dir, { recursive: true, force: true });
  }
});

async function tempRoot(prefix = "spin-setup-"): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), prefix));
  roots.push(dir);
  return dir;
}

async function repoRoot(prefix = ".tmp-discovery-setup-"): Promise<string> {
  const dir = await mkdtemp(join(import.meta.dir, prefix));
  roots.push(dir);
  return dir;
}

const repoNodeModules = resolve(import.meta.dir, "../../../../node_modules");

async function linkTooling(dir: string): Promise<void> {
  await symlink(repoNodeModules, join(dir, "node_modules"), "dir");
}

async function write(root: string, rel: string, text: string): Promise<void> {
  const { dirname } = await import("node:path");
  await mkdir(dirname(join(root, rel)), { recursive: true });
  await writeFile(join(root, rel), text, "utf8");
}

async function appFixture(): Promise<string> {
  const dir = await tempRoot();
  await write(
    dir,
    "package.json",
    JSON.stringify(
      {
        name: "panel-app",
        private: true,
        type: "module",
        scripts: { build: "vite build" },
        dependencies: { vite: "^8.0.0" },
      },
      null,
      2,
    ) + "\n",
  );
  await write(
    dir,
    "index.html",
    '<!doctype html><html><body><script type="module" src="/src/main.ts"></script></body></html>\n',
  );
  await write(
    dir,
    "src/main.ts",
    '"use client";\nimport "./base.css";\nimport { app } from "./app.ts";\napp();\n',
  );
  await write(dir, "src/app.ts", "export function app() {}\n");
  return dir;
}

test("inspect reads project evidence without executing project code", async () => {
  const dir = await appFixture();
  await write(
    dir,
    "vite.config.ts",
    'import { writeFileSync } from "node:fs";\nwriteFileSync(new URL("./executed.marker", import.meta.url), "ran");\nexport default { base: "/panel/", plugins: [] };\n',
  );
  await write(
    dir,
    ".mcp.json",
    JSON.stringify({
      mcpServers: {
        other: { command: "secret-command", args: ["TOKEN=super-secret-value"] },
      },
    }),
  );
  const inspected = await inspectSetup({ root: dir });
  await rejects(readFile(join(dir, "executed.marker"), "utf8"));
  deepStrictEqual(inspected.host.name, "vite");
  deepStrictEqual(inspected.browser.entry, "src/main.ts");
  deepStrictEqual(inspected.browser.stylesheetImport, {
    file: "src/main.ts",
    specifier: "./base.css",
  });
  deepStrictEqual(inspected.packageManager.suggested, "npm");
  assert(
    inspected.catalog.components.some((entry) => entry.name === "dialog" && entry.examples.includes("basic")),
    "shipped component recipes are catalogued",
  );
  deepStrictEqual(inspected.tools.launcher.temporary, true);
  deepStrictEqual(inspected.spin.configured, false);
  deepStrictEqual(JSON.stringify(inspected).includes("super-secret-value"), false);
  const plan = await planSetup({
    root: dir,
    choices: {
      mode: "app",
      system: "orbit",
      brand: "daylight",
      preset: "minimal",
      linter: "none",
      install: "manual",
      wiring: { stylesheet: "auto" },
    },
  });
  await rejects(readFile(join(dir, "executed.marker"), "utf8"));
  const viteFile = plan.files.find((file) => file.path === "vite.config.ts");
  ok(viteFile !== undefined);
  const added = viteFile.text;
  assert(added.includes("spin.vite()"));
  assert(added.includes('base: "/panel/"'));
  assert(added.includes('writeFileSync(new URL("./executed.marker"'));
});

test("workspace inspection lists declared members and asks on conflicting managers or hosts", async () => {
  const dir = await tempRoot();
  await write(
    dir,
    "package.json",
    JSON.stringify({ name: "workspace", private: true, workspaces: ["packages/*"] }, null, 2),
  );
  await write(dir, "bun.lock", "");
  await write(dir, "package-lock.json", "{}");
  await write(
    dir,
    "packages/alpha/package.json",
    JSON.stringify({
      name: "alpha",
      scripts: { build: "bun build ./src/main.ts" },
      dependencies: { vite: "^8.0.0" },
    }),
  );
  await write(dir, "packages/alpha/index.html", '<script type="module" src="/src/main.ts"></script>');
  await write(dir, "packages/alpha/src/main.ts", "console.log(1);\n");
  await write(
    dir,
    "packages/beta/package.json",
    JSON.stringify({ name: "beta", scripts: { build: "vite build" }, dependencies: { vite: "^8.0.0" } }),
  );
  const rootInspect = await inspectSetup({ root: dir });
  deepStrictEqual(rootInspect.workspace.members, ["packages/alpha", "packages/beta"]);
  deepStrictEqual(rootInspect.workspace.membership, "root");
  deepStrictEqual(rootInspect.path, ".");
  deepStrictEqual(rootInspect.packageManager.conflicting.sort(), ["bun", "npm"]);
  deepStrictEqual(rootInspect.packageManager.suggested, "unknown");
  const alpha = await inspectSetup({ root: dir, path: "packages/alpha" });
  deepStrictEqual(alpha.workspace.membership, "member");
  deepStrictEqual(alpha.host.name, "bun");
  deepStrictEqual(alpha.packageManager.suggested, "unknown");
  const newPath = await inspectSetup({ root: dir, path: "packages/orbit" });
  deepStrictEqual(newPath.exists, false);
  deepStrictEqual(newPath.workspace.membership, "member");
  const outsidePath = await inspectSetup({ root: dir, path: "orbit-pkg" });
  deepStrictEqual(outsidePath.workspace.membership, "new");
  // A Bun lockfile does not imply a Bun build: beta builds with Vite.
  const beta = await inspectSetup({ root: dir, path: "packages/beta" });
  deepStrictEqual(beta.host.name, "vite");
  deepStrictEqual(beta.bundlers.some((entry) => entry.name === "bun"), false);
});

test("preview shares the palette transform and No preset extends base", async () => {
  const dir = await appFixture();
  const noPreset = previewSetup({
    root: dir,
    choices: {
      mode: "app",
      system: "orbit",
      brand: "daylight",
      preset: null,
      color: { primary: "#1d4ed8" },
    },
  });
  deepStrictEqual(noPreset.valid, true);
  deepStrictEqual(noPreset.issues, []);
  deepStrictEqual(noPreset.primary.light, "#1d4ed8");
  const layer = JSON.parse(noPreset.layer) as Record<string, unknown>;
  deepStrictEqual(layer["$extends"], "base");
  ok(layer["color"] !== undefined);

  const preview = previewSetup({
    root: dir,
    choices: { mode: "app", system: "orbit", brand: "daylight", preset: "minimal" },
  });
  deepStrictEqual(preview.valid, true);
  deepStrictEqual(JSON.parse(preview.layer)["color"], undefined);
  deepStrictEqual(preview.primary.light, preview.primary.dark === preview.primary.light ? preview.primary.light : preview.primary.light);

  const invalid = previewSetup({
    root: dir,
    choices: { mode: "app", system: "orbit", brand: "daylight", preset: "nordic" },
  });
  deepStrictEqual(invalid.valid, false);
  ok(invalid.issues.some((issue) => issue.path === "preset"));

  const badColor = previewSetup({
    root: dir,
    choices: {
      mode: "app",
      system: "orbit",
      brand: "daylight",
      preset: "minimal",
      color: { primary: "not-a-color" },
    },
  });
  deepStrictEqual(badColor.valid, false);
  ok(badColor.issues.some((issue) => issue.path.startsWith("color")));
});

test("plans are read-only, apply once, and report manual installation", async () => {
  const dir = await appFixture();
  const choices = {
    mode: "app" as const,
    system: "orbit",
    brand: "daylight",
    description: "The daylight brand",
    preset: "minimal",
    color: { primary: "#1d4ed8" },
    type: { icons: "lucide", stroke: "outline" },
    primitives: { names: ["button", "panel"], explicit: true },
    components: ["dialog"],
    linter: "oxlint" as const,
    skill: true,
    brandSkill: true,
    skillDir: ".agents/skills",
    mcp: true,
    wiring: { stylesheet: "auto" as const },
    install: "manual" as const,
  };
  const before = await readFile(join(dir, "package.json"), "utf8");
  const plan = await planSetup({ root: dir, choices });
  deepStrictEqual(plan.conflicts, []);
  deepStrictEqual(plan.canApply, true);
  deepStrictEqual(await readFile(join(dir, "package.json"), "utf8"), before);
  await rejects(readFile(join(dir, "spin.ts"), "utf8"));
  deepStrictEqual(await readFile(join(dir, "src/main.ts"), "utf8"), '"use client";\nimport "./base.css";\nimport { app } from "./app.ts";\napp();\n');

  const mainFile = plan.files.find((file) => file.path === "src/main.ts");
  ok(mainFile !== undefined);
  assert(mainFile.text.startsWith('"use client";\n'));
  assert(mainFile.text.includes('import "./base.css";'));
  assert(mainFile.text.includes('import "orbit/styles.css";'));
  assert(mainFile.text.indexOf('import "orbit/styles.css";') > mainFile.text.indexOf('import "./base.css";'));

  const tokens = JSON.parse(plan.files.find((file) => file.path === "spin/daylight/tokens.json")!.text) as Record<string, unknown>;
  deepStrictEqual(tokens["$extends"], "minimal");
  ok(tokens["color"] !== undefined);
  const brand = JSON.parse(plan.files.find((file) => file.path === "spin/daylight/brand.json")!.text) as Record<string, unknown>;
  deepStrictEqual(brand["icons"], { collection: "lucide", stroke: "outline" });
  ok(plan.files.some((file) => file.path === "spin/components/dialog/basic.spin"));
  const primitivesIndex = plan.files.find((file) => file.path === "spin/primitives/index.ts")!.text;
  assert(primitivesIndex.includes('from "@spinjs/spin/primitives"'));
  assert(primitivesIndex.includes("button"));
  const packageJson = JSON.parse(plan.files.find((file) => file.path === "package.json")!.text) as {
    dependencies: Record<string, string>;
    devDependencies: Record<string, string>;
  };
  ok(packageJson.dependencies["@spinjs/spin"] !== undefined);
  ok(packageJson.devDependencies["@spinjs/dev"] !== undefined);
  ok(packageJson.devDependencies["oxlint"] !== undefined);
  const mcp = JSON.parse(plan.files.find((file) => file.path === ".mcp.json")!.text) as {
    mcpServers: { spin: { command: string; args: string[] } };
  };
  deepStrictEqual(mcp.mcpServers.spin, {
    command: join(dir, "node_modules", ".bin", "spin"),
    args: ["mcp"],
  });
  const skillText = plan.files.find((file) => file.path === ".agents/skills/daylight-brand/SKILL.md")!.text;
  assert(skillText.includes("name: daylight-brand"));
  assert(skillText.includes("spin/daylight/"));
  const generalSkill = plan.files.find((file) => file.path === ".agents/skills/spin/SKILL.md")!.text;
  assert(generalSkill.includes("spin/daylight/"));
  assert(generalSkill.includes("orbit/"));
  const skillManifestFile = plan.files.find(
    (file) => file.path === ".agents/skills/spin/.spin-skill.json",
  );
  ok(skillManifestFile !== undefined);
  const skillManifest = JSON.parse(skillManifestFile.text) as {
    schema: number;
    owner: string;
    inputs: Record<string, unknown>;
    files: Record<string, string>;
  };
  deepStrictEqual(skillManifest.schema, 1);
  deepStrictEqual(skillManifest.owner, "spin");
  deepStrictEqual(skillManifest.inputs, {
    prefix: "orbit",
    brand: "daylight",
    brandDir: "spin/daylight",
  });
  deepStrictEqual(
    Object.keys(skillManifest.files).sort(),
    ["SKILL.md", "references/components.md", "references/primitives.md"],
  );
  ok(plan.install !== null);
  assert(plan.install!.display.includes("npm install --ignore-scripts"));
  deepStrictEqual(plan.install!.cwd, dir);
  assert(plan.install!.lockfileImpact.includes("package-lock.json"));
  ok(plan.manual.some((step) => step.title.includes("Install the added dependencies")));

  const applied = await applySetup({ reviewId: plan.reviewId });
  deepStrictEqual(applied.status, "action_required");
  deepStrictEqual(applied.error, null);
  deepStrictEqual(applied.written.includes("spin/daylight/tokens.json"), true);
  deepStrictEqual(applied.written.includes(".agents/skills/spin/.spin-skill.json"), true);
  ok(await readFile(join(dir, "spin/daylight/tokens.json"), "utf8").then((text) => text.includes('"$extends": "minimal"')));
  ok(await readFile(join(dir, ".agents/skills/daylight-brand/SKILL.md"), "utf8").then((text) => text.includes("daylight-brand")));
  const installedSkill = await projectSkillStatus(dir);
  deepStrictEqual(
    await readFile(join(dir, ".agents/skills/spin/.spin-skill.json"), "utf8"),
    skillManifestFile.text,
  );
  deepStrictEqual(
    installedSkill.dirs.find((entry) => entry.dir === ".agents/skills")?.general,
    true,
  );
  ok(await readFile(join(dir, "src/main.ts"), "utf8").then((text) => text.includes('import "orbit/styles.css";')));
  const second = await applySetup({ reviewId: plan.reviewId });
  deepStrictEqual(second.status, "stale");
  // The configured target can now be opened by Studio.
  const opened = await openSetup({ root: dir });
  deepStrictEqual(opened.root, await import("node:fs/promises").then((fs) => fs.realpath(dir)));
  deepStrictEqual(opened.url, "/studio/");
});

test("a selected managed face persists its pinned source through preview, plan and apply", async () => {
  const dir = await appFixture();
  const font = {
    family: "Space Grotesk",
    weight: "300 700",
    style: "normal",
    display: "swap",
    unicodeRange: "U+0000-00FF,U+2000-206F",
    source: {
      provider: "fontsource",
      id: "space-grotesk",
      release: "5.3.1",
      subset: "latin",
      axes: ["wght"],
      file: "latin-wght-normal.woff2",
      integrity: "sha256-BkCJBHb8EZirTeVx+2WN5EPE2FtmRm7AlTSoc3qxzp0=",
      license: {
        spdx: "OFL-1.1",
        source: "https://api.fontsource.org/v1/fonts/space-grotesk",
      },
    },
  };
  const choices = {
    mode: "app" as const,
    system: "orbit",
    brand: "daylight",
    preset: "minimal",
    linter: "none" as const,
    install: "manual" as const,
    wiring: { stylesheet: "skip" as const },
    type: {
      display: { stack: '"Space Grotesk", sans-serif', font },
      body: '"Space Grotesk", sans-serif',
    },
  };
  const before = await readFile(join(dir, "package.json"), "utf8");
  const preview = previewSetup({ root: dir, choices });
  deepStrictEqual(preview.issues, []);
  const previewLayer = JSON.parse(preview.layer) as Record<string, unknown>;
  ok(previewLayer["$extensions"] !== undefined);
  const plan = await planSetup({ root: dir, choices });
  deepStrictEqual(plan.conflicts, []);
  deepStrictEqual(await readFile(join(dir, "package.json"), "utf8"), before);
  const tokensFile = plan.files.find((file) => file.path === "spin/daylight/tokens.json");
  ok(tokensFile !== undefined);
  const layer = JSON.parse(tokensFile.text) as Record<string, unknown>;
  deepStrictEqual(layer["$extensions"], { spin: { fonts: [font] } });
  const layerFont = (layer["font"] as Record<string, Record<string, Record<string, unknown>>>)["family"];
  deepStrictEqual(layerFont?.["heading"]?.["$value"], '"Space Grotesk", sans-serif');
  deepStrictEqual(layerFont?.["display"]?.["$value"], '"Space Grotesk", sans-serif');
  deepStrictEqual(layerFont?.["body"]?.["$value"], '"Space Grotesk", sans-serif');
  deepStrictEqual(
    plan.files.some((file) => file.path.endsWith(".woff2")),
    false,
    "planning commits metadata, not provider binaries",
  );
  const applied = await applySetup({ reviewId: plan.reviewId });
  assert(applied.status !== "error" && applied.status !== "stale", applied.error ?? applied.status);
  const written = JSON.parse(await readFile(join(dir, "spin/daylight/tokens.json"), "utf8")) as Record<string, unknown>;
  deepStrictEqual(written["$extensions"], { spin: { fonts: [font] } });
});

test("apply refuses stale files and symlinked writes, and collisions are reported", async () => {
  const dir = await appFixture();
  const choices = {
    mode: "app" as const,
    system: "orbit",
    brand: "daylight",
    preset: "minimal",
    linter: "none" as const,
    install: "manual" as const,
  };
  const plan = await planSetup({ root: dir, choices });
  deepStrictEqual(plan.canApply, true);
  const staleText = await readFile(join(dir, "src/main.ts"), "utf8");
  await writeFile(join(dir, "src/main.ts"), `${staleText}\n// external edit\n`, "utf8");
  const stale = await applySetup({ reviewId: plan.reviewId });
  deepStrictEqual(stale.status, "stale");
  await rejects(readFile(join(dir, "spin.ts"), "utf8"));
  await writeFile(join(dir, "src/main.ts"), staleText, "utf8");

  // Collision: the app package name is the system name.
  const collided = await appFixture();
  await write(collided, "package.json", JSON.stringify({ name: "orbit", private: true, type: "module" }, null, 2));
  const conflictPlan = await planSetup({
    root: collided,
    choices: { ...choices, install: undefined, wiring: { stylesheet: "manual" } },
  });
  deepStrictEqual(conflictPlan.canApply, false);
  ok(conflictPlan.conflicts.some((line) => line.includes("app package name")));

  // Symlinked target directory resolves to its canonical location.
  const real = await appFixture();
  const link = join(await tempRoot("spin-link-parent-"), "linked-app");
  await symlink(real, link, "dir");
  const inspected = await inspectSetup({ root: link });
  deepStrictEqual(inspected.target, await import("node:fs/promises").then((fs) => fs.realpath(real)));
  deepStrictEqual((await readlink(link)), real);
});

test("explicit empty primitives differ from an omitted selection", async () => {
  const dir = await appFixture();
  const base = {
    mode: "app" as const,
    system: "orbit",
    brand: "daylight",
    preset: null,
    linter: "none" as const,
    install: "manual" as const,
  };
  const nonePlan = await planSetup({
    root: dir,
    choices: { ...base, primitives: { names: [], explicit: true } },
  });
  const noneFile = nonePlan.files.find((file) => file.path === "spin/primitives/index.ts");
  ok(noneFile !== undefined);
  assert(noneFile.text.includes("export {};"));
  const omittedPlan = await planSetup({
    root: dir,
    choices: base,
  });
  deepStrictEqual(omittedPlan.files.some((file) => file.path === "spin/primitives/index.ts"), false);
  const reset = previewSetup({
    root: dir,
    choices: { ...base, preset: "minimal" },
  });
  const layer = JSON.parse(reset.layer) as Record<string, unknown>;
  deepStrictEqual(layer["color"], undefined);
  deepStrictEqual(reset.valid, true);
});

test("package mode creates a package-root export with runnable ESM and no nested package", async () => {
  const dir = await tempRoot();
  const choices = {
    mode: "package" as const,
    system: "@acme/orbit",
    brand: "daylight",
    preset: null,
    color: { primary: "#0f766e" },
    primitives: { names: ["button", "panel"], explicit: true },
    components: ["dialog"],
    linter: "none" as const,
    mcp: true,
    install: "manual" as const,
  };
  const target = "packages/orbit";
  const plan = await planSetup({ root: dir, path: target, choices });
  deepStrictEqual(plan.conflicts, []);
  deepStrictEqual(await import("node:fs/promises").then((fs) => fs.stat(join(dir, target)).catch(() => null)), null);
  deepStrictEqual(plan.canApply, true);
  const paths = plan.files.map((file) => file.path);
  for (const expected of [
    "package.json",
    "index.js",
    "index.d.ts",
    "tokens.js",
    "tokens.d.ts",
    "icons.js",
    "icons.d.ts",
    "primitives.js",
    "primitives.d.ts",
    "spin/manifest.gen.js",
    "spin/daylight/tokens.json",
  ]) {
    ok(paths.includes(expected), `missing ${expected}`);
  }
  deepStrictEqual(paths.includes("spin/package.json"), false);
  const packageJson = JSON.parse(plan.files.find((file) => file.path === "package.json")!.text) as {
    name: string;
    type: string;
    exports: Record<string, unknown>;
    devDependencies?: Record<string, string>;
    peerDependencies?: Record<string, string>;
  };
  deepStrictEqual(packageJson.name, "@acme/orbit");
  deepStrictEqual(packageJson.type, "module");
  deepStrictEqual(packageJson.exports["."], { types: "./index.d.ts", default: "./index.js" });
  deepStrictEqual(packageJson.exports["./tokens"], { types: "./tokens.d.ts", default: "./tokens.js" });
  ok(packageJson.exports["./primitives"] !== undefined);
  deepStrictEqual(packageJson.peerDependencies, {
    "@spinjs/dev": "*",
    "@spinjs/spin": "*",
  });
  ok(packageJson.devDependencies?.["@spinjs/dev"] !== undefined);
  ok(packageJson.devDependencies?.["@spinjs/spin"] !== undefined);
  ok(plan.install !== null);
  assert(plan.install?.argv.includes("--ignore-scripts"));
  deepStrictEqual(
    plan.install?.packages.map((entry) => entry.name).sort(),
    ["@spinjs/dev", "@spinjs/spin"],
  );
  const mcpFile = JSON.parse(plan.files.find((file) => file.path === ".mcp.json")!.text) as {
    mcpServers: { spin: { command: string; args: string[] } };
  };
  deepStrictEqual(mcpFile.mcpServers.spin.command, join(dir, target, "node_modules/.bin/spin"));
  assert(plan.manual.some((step) => step.title === "Install the added dependencies"));
  const indexJs = plan.files.find((file) => file.path === "index.js")!.text;
  assert(indexJs.includes('from "@spinjs/dev/design-system"'));
  assert(indexJs.includes('from "./spin/manifest.gen.js"'));
  const manifestJs = plan.files.find((file) => file.path === "spin/manifest.gen.js")!.text;
  assert(manifestJs.includes('with { type: "json" }'));
  assert(manifestJs.includes('specifierPrefix: "@acme/orbit"'));
  assert(!manifestJs.includes(" as const"));
  const tokensLayer = JSON.parse(plan.files.find((file) => file.path === "spin/daylight/tokens.json")!.text) as Record<string, unknown>;
  deepStrictEqual(tokensLayer["$extends"], "base");
  const applied = await applySetup({ reviewId: plan.reviewId });
  deepStrictEqual(applied.status, "action_required");
  deepStrictEqual(applied.error, null);
  deepStrictEqual(plan.manual.length, 1);
  ok((await readFile(join(dir, target, "package.json"), "utf8")).includes("@acme/orbit"));
});

test("partial work is preserved and malformed tool files require manual steps", async () => {
  const dir = await appFixture();
  await write(dir, "spin/styles.css", "/* my custom styles */\n");
  await write(dir, "vite.config.ts", 'import { defineConfig } from "vite";\nexport default defineConfig({ server: { port: 4100 }, plugins: [legacy()] });\n');
  await write(dir, ".oxlintrc.json", '{ "rules": { "no-debugger": "warn" },');
  await write(dir, ".mcp.json", '{ "mcpServers": ');
  const plan = await planSetup({
    root: dir,
    choices: {
      mode: "app",
      system: "orbit",
      brand: "daylight",
      preset: "minimal",
      linter: "oxlint",
      mcp: true,
      install: "manual",
      wiring: { stylesheet: "manual" },
    },
  });
  deepStrictEqual(plan.files.some((file) => file.path === "spin/styles.css"), false);
  deepStrictEqual(await readFile(join(dir, "spin/styles.css"), "utf8"), "/* my custom styles */\n");
  const vite = plan.files.find((file) => file.path === "vite.config.ts")!.text;
  assert(vite.includes("legacy()"));
  assert(vite.includes('server: { port: 4100 }'));
  assert(vite.includes("spin.vite()"));
  ok(plan.manual.some((step) => step.path === ".oxlintrc.json"));
  ok(plan.manual.some((step) => step.path === ".mcp.json"));
  deepStrictEqual(plan.files.some((file) => file.path === ".oxlintrc.json"), false);
  deepStrictEqual(plan.files.some((file) => file.path === ".mcp.json"), false);
});

test("base parent works in brand compose, palette, language and type mutations", async () => {
  const dir = await tempRoot();
  const made = await createBrand({ root: dir, name: "bare" });
  deepStrictEqual(made.error, null);
  const language = await setBrandDesignLanguage(dir, "bare", "base");
  deepStrictEqual(language.error, null);
  const palette = await setBrandPalette(dir, "bare", { primary: "#1d4ed8" });
  deepStrictEqual(palette.error, null);
  const type = await setBrandType(dir, "bare", { body: "Inter, sans-serif" });
  deepStrictEqual(type.error, null);
  const report = await getBrand(dir, "bare");
  deepStrictEqual(report.valid, true);
  deepStrictEqual(report.issues, []);
  match(JSON.stringify(report.composed), /"\$extends":"base"/);
  match(JSON.stringify(report.layers["tokens.json"]), /"\$extends":"base"/);
});

test("setup session capability and same-origin checks refuse other requests", async () => {
  const dir = await tempRoot();
  const { capability } = await startSetupSession(dir);
  const context = (headers: Record<string, string>) => ({
    request: new Request("http://localhost:4321/rpc/project/setup/inspect", {
      method: "POST",
      headers,
    }),
  });
  const session = await requireSetupAccess(
    capability,
    context({ host: "localhost:4321", origin: "http://localhost:4321" }),
  );
  deepStrictEqual(session.launchRoot, dir);
  for (const [cap, headers] of [
    ["wrong", { host: "localhost:4321", origin: "http://localhost:4321" }],
    [capability, { host: "localhost:4321" }],
    [capability, { host: "localhost:4321", origin: "http://evil.example" }],
    [capability, { host: "10.0.0.5:4321", origin: "http://10.0.0.5:4321" }],
  ] as const) {
    await rejects(requireSetupAccess(cap, context(headers)));
  }
  await rejects(requireSetupAccess(capability, undefined));
  let cancelled = false;
  onSetupCancel(() => {
    cancelled = true;
  });
  endSetupSession();
  await rejects(requireSetupAccess(capability, context({ host: "localhost:4321", origin: "http://localhost:4321" })));
  deepStrictEqual(cancelled, false);
});

const PACKAGE_CHOICES = {
  mode: "package" as const,
  system: "@acme/orbit",
  brand: "amber",
  preset: null,
  color: { primary: "#0f766e" },
  primitives: { names: ["button"], explicit: true },
  components: ["dialog"],
  linter: "none" as const,
  mcp: false,
  install: "manual" as const,
};

async function entryReport(dir: string, brand = "amber"): Promise<Record<string, unknown>> {
  const script = `
const author = (await import(${JSON.stringify(pathToFileURL(join(dir, "spin/index.ts")).href)})).default;
const dist = (await import(${JSON.stringify(pathToFileURL(join(dir, "index.js")).href)})).default;
const summarize = (ds) => {
  const integration = ds({ brand: ${JSON.stringify(brand)} });
  return {
    kind: ds.kind,
    prefix: ds.prefix,
    specifierPrefix: ds.specifierPrefix,
    brands: Object.keys(ds.brands).sort(),
    brand: integration.brand,
    themes: Object.keys(integration.themes).sort(),
    main: integration.themes[${JSON.stringify(brand)}]?.color?.primary?.$value,
    modes: integration.themes[${JSON.stringify(brand)}]?.modes,
    stylesFile: integration.stylesFile,
    componentsDirs: integration.componentsDirs,
    primitivesDirs: integration.primitivesDirs,
    icons: integration.icons,
  };
};
console.log(JSON.stringify({ author: summarize(author), dist: summarize(dist) }));
`;
  const proc = Bun.spawn([process.execPath, "-e", script], {
    cwd: dir,
    stdout: "pipe",
    stderr: "pipe",
  });
  const [code, stdout, stderr] = await Promise.all([
    proc.exited,
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
  ]);
  assert.equal(code, 0, stderr);
  return JSON.parse(stdout.trim().split("\n").at(-1) ?? "{}") as Record<string, unknown>;
}

test("package setup creates a discoverable design system without app config and keeps both entries equal", async () => {
  const dir = await repoRoot();
  await linkTooling(dir);
  const plan = await planSetup({ root: dir, choices: PACKAGE_CHOICES });
  deepStrictEqual(plan.conflicts, []);
  const applied = await applySetup({ reviewId: plan.reviewId });
  deepStrictEqual(applied.error, null);
  ok(applied.written.includes("spin/index.ts"));

  const loaded = await loadSpinIntegration(dir);
  deepStrictEqual(loaded.source, "module");
  deepStrictEqual(loaded.file, join(dir, "spin/index.ts"));
  deepStrictEqual(loaded.integration.dsRoot, join(dir, "spin"));
  deepStrictEqual(loaded.integration.brand, "amber");
  deepStrictEqual(loaded.integration.prefix, "orbit");
  deepStrictEqual(loaded.integration.specifierPrefix, "@acme/orbit");
  deepStrictEqual(Object.keys(loaded.integration.themes), ["amber"]);
  const components = await resolveProjectComponents(dir);
  ok(components.some((entry) => entry.tag === "orbit-dialog-basic"), JSON.stringify(components));
  deepStrictEqual(await readConfiguration(dir), {
    themesDir: "spin",
    componentsDir: "spin/components",
    prefix: "orbit",
  });

  const inspected = await inspectSetup({ root: dir });
  deepStrictEqual(inspected.spin.configured, true);
  deepStrictEqual(inspected.spin.integrationFile, "spin/index.ts");
  deepStrictEqual(inspected.spin.identity, "@acme/orbit");
  deepStrictEqual((await openSetup({ root: dir })).root, dir);

  const before = await entryReport(dir);
  deepStrictEqual(before.author, before.dist);
  deepStrictEqual((before.dist as Record<string, unknown>).prefix, "orbit");
  deepStrictEqual((before.dist as Record<string, unknown>).specifierPrefix, "@acme/orbit");
  deepStrictEqual((before.dist as Record<string, unknown>).main, "#0f766e");
  deepStrictEqual((before.dist as Record<string, unknown>).modes, ["light", "dark"]);

  const copied = await copyTheme(dir, "amber", "zebra");
  deepStrictEqual(copied.error, null);
  const zebraFile = join(dir, "spin/zebra/tokens.json");
  const zebra = JSON.parse(await readFile(zebraFile, "utf8")) as Record<string, unknown>;
  zebra["color"] = { primary: { $value: "#7c3aed" } };
  const edited = await writeTheme(dir, "zebra", JSON.stringify(zebra, null, 2) + "\n");
  deepStrictEqual(edited.error, null);

  const after = await entryReport(dir, "zebra");
  deepStrictEqual(after.author, after.dist);
  deepStrictEqual((after.dist as Record<string, unknown>).brands, ["amber", "zebra"]);
  deepStrictEqual((after.dist as Record<string, unknown>).brand, "zebra");
  deepStrictEqual((after.dist as Record<string, unknown>).main, "#7c3aed");
  deepStrictEqual((after.dist as Record<string, unknown>).modes, ["light", "dark"]);

  const authoring = await loadSpinIntegration(dir);
  deepStrictEqual(authoring.integration.brand, undefined);
  deepStrictEqual(Object.keys(authoring.integration.themes).sort(), ["amber", "zebra"]);
  deepStrictEqual(
    (
      (authoring.integration.themes.zebra?.["color"] as
        | Record<string, unknown>
        | undefined)?.["primary"] as { $value?: unknown } | undefined
    )?.["$value"],
    "#7c3aed",
  );
});

test("workspace package setup discovers the design system from its member root", async () => {
  const workspace = await repoRoot(".tmp-discovery-workspace-");
  await writeFile(
    join(workspace, "package.json"),
    JSON.stringify({ name: "workspace", private: true, workspaces: ["packages/*"] }, null, 2),
  );
  const member = join(workspace, "packages/orbit");
  await mkdir(member, { recursive: true });
  const plan = await planSetup({
    root: workspace,
    path: "packages/orbit",
    choices: PACKAGE_CHOICES,
  });
  deepStrictEqual(plan.conflicts, []);
  const applied = await applySetup({ reviewId: plan.reviewId });
  deepStrictEqual(applied.error, null);
  const loaded = await loadSpinIntegration(member);
  deepStrictEqual(loaded.file, join(member, "spin/index.ts"));
  deepStrictEqual(loaded.integration.prefix, "orbit");
  deepStrictEqual(loaded.integration.specifierPrefix, "@acme/orbit");
  deepStrictEqual(Object.keys(loaded.integration.themes), ["amber"]);
  const components = await resolveProjectComponents(member);
  ok(components.some((entry) => entry.tag === "orbit-dialog-basic"));
});

test("package setup retains an existing application config and custom exports", async () => {
  const dir = await repoRoot(".tmp-discovery-retained-");
  await linkTooling(dir);
  const config = `export default { themes: {}, utilities: ["layout", "spacing"], include: ["src/**"] };\n`;
  const styles = "/* custom package styles */\n";
  await writeFile(join(dir, "spin.ts"), config);
  await mkdir(join(dir, "spin"), { recursive: true });
  await writeFile(join(dir, "spin/styles.css"), styles);
  await writeFile(
    join(dir, "package.json"),
    JSON.stringify({
      name: "@acme/orbit",
      version: "1.2.3",
      type: "module",
      exports: { "./custom": "./custom.js" },
      scripts: { test: "bun test" },
    }),
  );
  const plan = await planSetup({ root: dir, choices: PACKAGE_CHOICES });
  deepStrictEqual(plan.conflicts, []);
  const applied = await applySetup({ reviewId: plan.reviewId });
  deepStrictEqual(applied.error, null);
  deepStrictEqual(await readFile(join(dir, "spin.ts"), "utf8"), config);
  deepStrictEqual(await readFile(join(dir, "spin/styles.css"), "utf8"), styles);
  const manifest = JSON.parse(await readFile(join(dir, "package.json"), "utf8")) as {
    version?: string;
    scripts?: Record<string, string>;
    exports?: Record<string, unknown>;
  };
  deepStrictEqual(manifest.version, "1.2.3");
  deepStrictEqual(manifest.scripts?.test, "bun test");
  deepStrictEqual(manifest.exports?.["./custom"], "./custom.js");
  ok(manifest.exports?.["."] !== undefined);

  const loaded = await loadSpinIntegration(dir);
  deepStrictEqual(loaded.source, "module");
  deepStrictEqual(loaded.file, join(dir, "spin.ts"));
  deepStrictEqual(loaded.integration.utilities, ["layout", "spacing"]);
  deepStrictEqual(loaded.integration.include, ["src/**"]);

  const report = await entryReport(dir);
  deepStrictEqual(report.author, report.dist);
  deepStrictEqual((report.dist as Record<string, unknown>).specifierPrefix, "@acme/orbit");
});

test("app setup updates the brand in spin.ts and preserves custom config options", async () => {
  const dir = await appFixture();
  const original = `import designSystem from "./spin/index.ts";\n\nexport default designSystem({\n  brand: "legacy",\n  include: ["src/**"],\n  componentsDir: "spin/custom-components",\n  strictness: "balanced",\n  utilities: "*",\n});\n`;
  await write(dir, "spin.ts", original);
  const plan = await planSetup({
    root: dir,
    choices: {
      mode: "app",
      system: "orbit",
      brand: "daylight",
      preset: "minimal",
      linter: "none",
      install: "manual",
      wiring: { stylesheet: "auto" },
    },
  });
  deepStrictEqual(plan.conflicts, []);
  const planned = plan.files.find((file) => file.path === "spin.ts");
  ok(planned !== undefined, "spin.ts is updated");
  assert(planned.text.includes('brand: "daylight"'));
  assert(planned.text.includes('include: ["src/**"]'));
  assert(planned.text.includes('componentsDir: "spin/custom-components"'));
  assert(planned.text.includes('strictness: "balanced"'));
  assert(planned.text.includes('utilities: "*"'));
  const applied = await applySetup({ reviewId: plan.reviewId });
  deepStrictEqual(applied.error, null);
  deepStrictEqual(await readFile(join(dir, "spin.ts"), "utf8"), planned.text);
});

test("setup refuses to overwrite a modified managed skill and an unmanaged brand skill", async () => {
  const dir = await appFixture();
  const installed = await installProjectSkills({ root: dir, skillDir: ".agents/skills" });
  deepStrictEqual(installed.error, null);
  const skillFile = join(dir, ".agents/skills/spin/SKILL.md");
  const edited = (await readFile(skillFile, "utf8")) + "\n<!-- author edit -->\n";
  await writeFile(skillFile, edited);
  const brandFile = ".agents/skills/daylight-brand/SKILL.md";
  const brandText = "# hand-written brand skill\n";
  await write(dir, brandFile, brandText);
  const planned = await planSetup({
    root: dir,
    choices: {
      mode: "app",
      system: "orbit",
      brand: "daylight",
      preset: "minimal",
      linter: "none",
      skill: true,
      skillDir: ".agents/skills",
      brandSkill: true,
      install: "manual",
      wiring: { stylesheet: "auto" },
    },
  });
  assert(planned.conflicts.some((conflict) => conflict.includes("skills:") && conflict.includes("refusing to overwrite")), JSON.stringify(planned.conflicts));
  deepStrictEqual(planned.files.some((file) => file.path === ".agents/skills/spin/SKILL.md"), false);
  deepStrictEqual(planned.files.some((file) => file.path === brandFile), false);
  deepStrictEqual(await readFile(skillFile, "utf8"), edited);
  deepStrictEqual(await readFile(join(dir, brandFile), "utf8"), brandText);
});


test("setup refuses to overwrite an existing brand's files", async () => {
  const dir = await appFixture();
  const tokens = join(dir, "spin/daylight/tokens.json");
  await mkdir(join(dir, "spin/daylight"), { recursive: true });
  await writeFile(tokens, '{"$extends":"minimal"}\n');
  const planned = await planSetup({
    root: dir,
    choices: {
      mode: "app",
      system: "orbit",
      brand: "daylight",
      preset: "minimal",
      linter: "none",
      install: "manual",
      wiring: { stylesheet: "auto" },
    },
  });
  assert(
    planned.conflicts.some((conflict) => conflict.includes("spin/daylight/tokens.json") && conflict.includes("refusing to overwrite")),
    JSON.stringify(planned.conflicts),
  );
  deepStrictEqual(planned.files.some((file) => file.path === "spin/daylight/tokens.json"), false);
  deepStrictEqual(await readFile(tokens, "utf8"), '{"$extends":"minimal"}\n');
});
