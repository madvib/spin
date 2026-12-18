import assert, { deepStrictEqual } from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { designLanguages } from "@spinjs/theme";
import {
  SKILL_MANIFEST_FILENAME,
  installProjectSkills,
  planProjectSkills,
  projectSkillStatus,
  renderBrandSkill,
} from "./skill.ts";

function digest(content: string): string {
  return createHash("sha256").update(content, "utf8").digest("hex");
}

function localProject(): string {
  const root = mkdtempSync(join(tmpdir(), "spin-skill-currency-"));
  mkdirSync(join(root, "spin", "acme"), { recursive: true });
  writeFileSync(
    join(root, "spin.ts"),
    'export default { themes: { acme: {} }, brand: "acme", specifierPrefix: "acme-ui" };\n',
  );
  writeFileSync(
    join(root, "spin", "acme", "tokens.json"),
    JSON.stringify({ $extends: "minimal", color: { primary: { $value: "#123456" } } }),
  );
  return root;
}

function readManifest(root: string, dir = ".agents/skills"): Record<string, unknown> {
  return JSON.parse(
    readFileSync(join(root, dir, "spin", SKILL_MANIFEST_FILENAME), "utf8"),
  ) as Record<string, unknown>;
}

describe("project agent skill installation", () => {
  let root: string;

  before(() => {
    root = mkdtempSync(join(tmpdir(), "spin-skill-"));
    mkdirSync(join(root, "spin", "acme"), { recursive: true });
    mkdirSync(join(root, "spin", "components"), { recursive: true });
    writeFileSync(
      join(root, "spin.ts"),
      `export default { themes: { acme: {} }, brand: "acme", componentsDir: ${JSON.stringify(join(root, "spin", "components"))} };\n`,
    );
    writeFileSync(
      join(root, "spin", "acme", "brand.json"),
      JSON.stringify({ name: "acme", icons: { collection: "phosphor", stroke: "outline" } }),
    );
    writeFileSync(
      join(root, "spin", "acme", "tokens.json"),
      JSON.stringify({ $extends: "editorial", modes: ["light", "dark"] }),
    );
    writeFileSync(
      join(root, "spin", "components", "menu.spin"),
      `<button type="button">Menu</button>\n`,
    );
    mkdirSync(join(root, "spin", "components", "select"), { recursive: true });
    writeFileSync(
      join(root, "spin", "components", "select", "basic.spin"),
      `<button type="button">Choose</button>\n`,
    );
  });

  after(() => {
    rmSync(root, { recursive: true, force: true });
  });

  it("writes general spin skill and <brand>-brand skill into a chosen directory", async () => {
    const result = await installProjectSkills({
      root,
      skillDir: ".claude/skills",
      general: true,
      brandSkill: true,
    });
    deepStrictEqual(result.error, null);
    deepStrictEqual(result.written, [
      ".claude/skills/spin/SKILL.md",
      ".claude/skills/spin/references/components.md",
      ".claude/skills/spin/references/primitives.md",
      ".claude/skills/spin/.spin-skill.json",
      ".claude/skills/acme-brand/SKILL.md",
    ]);

    const generalText = readFileSync(join(root, ".claude/skills/spin/SKILL.md"), "utf8");
    assert(generalText.includes("spin/acme/"));
    assert(generalText.includes("production build"));
    assert(generalText.includes("spin/closed-vocabulary"));

    const brandText = readFileSync(join(root, ".claude/skills/acme-brand/SKILL.md"), "utf8");
    assert(brandText.includes("name: acme-brand"));
    assert(brandText.includes("`phosphor` (outline)"));
    assert(brandText.includes("`menu`"));
    assert(brandText.includes("`select/basic`"));
    assert(brandText.includes("## Project Components (`spin/components/`)"));

    const status = await projectSkillStatus(root);
    const claude = status.dirs.find((d) => d.dir === ".claude/skills");
    assert(claude !== undefined);
    deepStrictEqual(claude.dir, ".claude/skills");
    deepStrictEqual(claude.general, true);
    deepStrictEqual(claude.brandSkill, "acme-brand");
    deepStrictEqual(claude.state, "current");
    deepStrictEqual(claude.source, "@spinjs/dev");
    deepStrictEqual(claude.installedSource, "@spinjs/dev");
    deepStrictEqual(claude.installedVersion, claude.availableVersion);
    deepStrictEqual(claude.prefix, "acme-ui");
    deepStrictEqual(claude.brandDir, "spin/acme");
    deepStrictEqual(claude.installedPrefix, "acme-ui");
    deepStrictEqual(claude.installedBrandDir, "spin/acme");
    deepStrictEqual(claude.nextStep, null);
    deepStrictEqual(
      claude.files.map((file) => file.state),
      ["current", "current", "current"],
    );
    const manifest = readManifest(root, ".claude/skills") as {
      version: string;
      files: Record<string, string>;
    };
    deepStrictEqual(manifest.version, claude.availableVersion);
    deepStrictEqual(
      manifest.files["SKILL.md"],
      digest(readFileSync(join(root, ".claude/skills/spin/SKILL.md"), "utf8")),
    );
  });

  it("installs the authoring guidance and component references agents can follow", async () => {
    const result = await installProjectSkills({ root, skillDir: ".agents/skills", general: true });
    deepStrictEqual(result.error, null);
    const dir = join(root, ".agents/skills/spin");
    const skill = readFileSync(join(dir, "SKILL.md"), "utf8");
    assert(skill.includes("spin/acme/"));
    assert(skill.includes('from "acme-ui/tokens"'));
    assert(skill.includes("references/components.md"));
    assert(skill.includes("references/primitives.md"));
    const components = readFileSync(join(dir, "references/components.md"), "utf8");
    assert(components.includes("s.Trigger("));
    assert(components.includes('import "acme-ui/components"'));
    const primitives = readFileSync(join(dir, "references/primitives.md"), "utf8");
    assert(primitives.includes("button"));
  });

  it("shows the package imports a shared design system exposes", async () => {
    const project = mkdtempSync(join(tmpdir(), "spin-package-skill-"));
    try {
      writeFileSync(
        join(project, "spin.ts"),
        'export default { themes: { shop: {} }, brand: "shop", specifierPrefix: "@team/ui" };',
      );
      await installProjectSkills({ root: project, skillDir: ".agents/skills" });
      const dir = join(project, ".agents/skills/spin");
      const read = (file: string) => readFileSync(join(dir, file), "utf8");
      assert(read("SKILL.md").includes('from "@team/ui/tokens"'));
      assert(read("references/components.md").includes('import "@team/ui/components"'));
      assert(read("references/primitives.md").includes("`@team/ui/primitives`"));
    } finally {
      rmSync(project, { recursive: true, force: true });
    }
  });

  it("describes a custom brand directory and names facts the files do not specify", async () => {
    const brand = join(root, "custom", "daylight");
    mkdirSync(brand, { recursive: true });
    writeFileSync(join(brand, "tokens.json"), JSON.stringify({ modes: ["light"] }));
    const skill = await renderBrandSkill(root, "custom/daylight");
    assert(skill !== null);
    assert(skill.text.includes("`custom/daylight/`"));
    assert(skill.text.includes("**Modes:** light"));
    assert(skill.text.includes("**Design language:** not declared in brand files"));
    assert(skill.text.includes("**Icons:** not declared in brand files"));
  });

  it("refuses skill directories that escape the project root", async () => {
    const escaped = await installProjectSkills({
      root,
      skillDir: "../outside",
      general: true,
    });
    assert(escaped.error !== null && escaped.error.includes("escapes"));
    deepStrictEqual(escaped.written, []);
  });
  it("renders spent values resolved through the $extends chain", async () => {
    const skill = await renderBrandSkill(root);
    assert(skill !== null);
    assert(skill.text.includes("primary(#c8102e"));
    assert(skill.text.includes("40rem"));
  });

  it("lets brand tokens win over the language in spent values", async () => {
    const brand = join(root, "custom", "probe");
    mkdirSync(brand, { recursive: true });
    writeFileSync(
      join(brand, "tokens.json"),
      JSON.stringify({
        $extends: "editorial",
        color: {
          "halide-probe": {
            $value: "#0dd1ec",
            $modes: { dark: "{color.halide-ink}" },
          },
          "halide-ink": { $value: "#06202a" },
        },
      }),
    );
    const skill = await renderBrandSkill(root, "custom/probe");
    assert(skill !== null);
    assert(skill.text.includes("halide-probe(#0dd1ec"));
    assert(skill.text.includes("halide-probe(#0dd1ec/#06202a)"));
  });

  it("records ownership and version, and token changes do not rewrite instructions", async () => {
    const project = localProject();
    try {
      const installed = await installProjectSkills({ root: project, skillDir: ".agents/skills" });
      deepStrictEqual(installed.error, null);
      const manifest = readManifest(project) as {
        schema: number;
        owner: string;
        name: string;
        source: string;
        version: string;
        inputs: Record<string, unknown>;
        files: Record<string, string>;
      };
      deepStrictEqual(manifest.schema, 1);
      deepStrictEqual(manifest.owner, "spin");
      deepStrictEqual(manifest.name, "spin");
      deepStrictEqual(manifest.source, "@spinjs/dev");
      deepStrictEqual(manifest.inputs, {
        prefix: "acme-ui",
        brand: "acme",
        brandDir: "spin/acme",
      });
      deepStrictEqual(Object.keys(manifest.files).sort(), [
        "SKILL.md",
        "references/components.md",
        "references/primitives.md",
      ]);
      for (const [path, digestValue] of Object.entries(manifest.files)) {
        deepStrictEqual(
          digestValue,
          digest(readFileSync(join(project, ".agents/skills/spin", path), "utf8")),
        );
      }

      const status = await projectSkillStatus(project);
      const entry = status.dirs.find((d) => d.dir === ".agents/skills");
      assert(entry !== undefined);
      deepStrictEqual(entry.state, "current");
      deepStrictEqual(entry.installedVersion, entry.availableVersion);
      deepStrictEqual(entry.installedVersion, manifest.version);
      deepStrictEqual(entry.source, "@spinjs/dev");
      deepStrictEqual(entry.installedSource, "@spinjs/dev");
      deepStrictEqual(entry.prefix, "acme-ui");
      deepStrictEqual(entry.installedPrefix, "acme-ui");
      deepStrictEqual(entry.brandDir, "spin/acme");
      deepStrictEqual(entry.installedBrandDir, "spin/acme");
      deepStrictEqual(entry.files.map((file) => file.state), ["current", "current", "current"]);

      writeFileSync(
        join(project, "spin", "acme", "tokens.json"),
        JSON.stringify({ $extends: "minimal", color: { primary: { $value: "#abcdef" } } }),
      );
      const afterTokens = await projectSkillStatus(project);
      deepStrictEqual(afterTokens, status);
      const refresh = await installProjectSkills({ root: project, skillDir: ".agents/skills" });
      deepStrictEqual(refresh, { written: [], error: null });
    } finally {
      rmSync(project, { recursive: true, force: true });
    }
  });

  it("detects an older unchanged managed copy, refreshes it, and preserves extra files", async () => {
    const project = localProject();
    try {
      await installProjectSkills({ root: project, skillDir: ".agents/skills" });
      const manifest = readManifest(project) as {
        version: string;
        files: Record<string, string>;
      };
      const currentVersion = manifest.version;
      const oldSkill = "# Old managed skill\n";
      writeFileSync(join(project, ".agents/skills/spin/SKILL.md"), oldSkill);
      manifest.version = "0.0.1";
      manifest.files["SKILL.md"] = digest(oldSkill);
      writeFileSync(
        join(project, ".agents/skills/spin", SKILL_MANIFEST_FILENAME),
        JSON.stringify(manifest, null, 2),
      );
      const extra = join(project, ".agents/skills/spin/notes.md");
      writeFileSync(extra, "team note\n");

      const before = await projectSkillStatus(project);
      const entry = before.dirs.find((d) => d.dir === ".agents/skills");
      assert(entry !== undefined);
      deepStrictEqual(entry.state, "update-available");
      deepStrictEqual(entry.installedVersion, "0.0.1");
      deepStrictEqual(entry.availableVersion, currentVersion);
      deepStrictEqual(entry.files.find((file) => file.path === "SKILL.md")?.state, "outdated");
      assert((entry.nextStep ?? "").includes("spin skill install --skill-dir .agents/skills"));

      const refreshed = await installProjectSkills({ root: project, skillDir: ".agents/skills" });
      deepStrictEqual(refreshed.error, null);
      deepStrictEqual(refreshed.written.includes(".agents/skills/spin/SKILL.md"), true);
      assert(readFileSync(join(project, ".agents/skills/spin/SKILL.md"), "utf8").includes("# Spin UI authoring"));
      deepStrictEqual((readManifest(project) as { version: string }).version, currentVersion);
      deepStrictEqual(readFileSync(extra, "utf8"), "team note\n");
      const after = await projectSkillStatus(project);
      deepStrictEqual(after.dirs.find((d) => d.dir === ".agents/skills")?.state, "current");
      deepStrictEqual(after, await projectSkillStatus(project));
    } finally {
      rmSync(project, { recursive: true, force: true });
    }
  });

  it("refuses to downgrade a newer managed copy", async () => {
    const project = localProject();
    try {
      await installProjectSkills({ root: project, skillDir: ".agents/skills" });
      const manifestPath = join(project, ".agents/skills/spin", SKILL_MANIFEST_FILENAME);
      const manifest = readManifest(project) as { version: string };
      manifest.version = "99.0.0";
      writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
      const skillPath = join(project, ".agents/skills/spin/SKILL.md");
      const installedSkill = readFileSync(skillPath, "utf8");

      const status = await projectSkillStatus(project);
      const entry = status.dirs.find((d) => d.dir === ".agents/skills");
      assert(entry !== undefined);
      deepStrictEqual(entry.state, "newer");
      deepStrictEqual(entry.installedVersion, "99.0.0");
      const refused = await installProjectSkills({ root: project, skillDir: ".agents/skills" });
      deepStrictEqual(refused.written, []);
      assert(refused.error !== null);
      assert.match(refused.error, /newer than available|refusing to downgrade/);
      deepStrictEqual(readFileSync(skillPath, "utf8"), installedSkill);
      deepStrictEqual((readManifest(project) as { version: string }).version, "99.0.0");
    } finally {
      rmSync(project, { recursive: true, force: true });
    }
  });

  it("detects same-version content drift", async () => {
    const project = localProject();
    try {
      await installProjectSkills({ root: project, skillDir: ".agents/skills" });
      const manifest = readManifest(project) as { files: Record<string, string> };
      const drifted = "drifted instructions with the same version\n";
      writeFileSync(join(project, ".agents/skills/spin/SKILL.md"), drifted);
      manifest.files["SKILL.md"] = digest(drifted);
      writeFileSync(
        join(project, ".agents/skills/spin", SKILL_MANIFEST_FILENAME),
        JSON.stringify(manifest, null, 2),
      );
      const before = await projectSkillStatus(project);
      const entry = before.dirs.find((d) => d.dir === ".agents/skills");
      assert(entry !== undefined);
      deepStrictEqual(entry.state, "update-available");
      deepStrictEqual(entry.installedVersion, entry.availableVersion);
      deepStrictEqual(entry.files.find((file) => file.path === "SKILL.md")?.state, "outdated");

      const refreshed = await installProjectSkills({ root: project, skillDir: ".agents/skills" });
      deepStrictEqual(refreshed.error, null);
      assert(readFileSync(join(project, ".agents/skills/spin/SKILL.md"), "utf8").includes("# Spin UI authoring"));
      deepStrictEqual(
        (await projectSkillStatus(project)).dirs.find((d) => d.dir === ".agents/skills")?.state,
        "current",
      );
    } finally {
      rmSync(project, { recursive: true, force: true });
    }
  });

  it("detects a moved prefix and refreshes untouched copies", async () => {
    const project = localProject();
    try {
      await installProjectSkills({ root: project, skillDir: ".agents/skills" });
      writeFileSync(
        join(project, "spin.ts"),
        'export default { themes: { acme: {} }, brand: "acme", specifierPrefix: "@team/ui" };\n',
      );
      const before = await projectSkillStatus(project);
      const entry = before.dirs.find((d) => d.dir === ".agents/skills");
      assert(entry !== undefined);
      deepStrictEqual(entry.state, "update-available");
      deepStrictEqual(entry.prefix, "@team/ui");
      deepStrictEqual(entry.installedPrefix, "acme-ui");
      deepStrictEqual(entry.files.find((file) => file.path === "SKILL.md")?.state, "outdated");

      const refreshed = await installProjectSkills({ root: project, skillDir: ".agents/skills" });
      deepStrictEqual(refreshed.error, null);
      assert(readFileSync(join(project, ".agents/skills/spin/SKILL.md"), "utf8").includes("@team/ui/"));
      deepStrictEqual(
        (readManifest(project) as { inputs: { prefix: string } }).inputs.prefix,
        "@team/ui",
      );
      deepStrictEqual(
        (await projectSkillStatus(project)).dirs.find((d) => d.dir === ".agents/skills")?.state,
        "current",
      );
    } finally {
      rmSync(project, { recursive: true, force: true });
    }
  });

  it("refuses to overwrite edited skills and reference files, including missing references", async () => {
    const project = localProject();
    try {
      await installProjectSkills({ root: project, skillDir: ".agents/skills" });
      const skillPath = join(project, ".agents/skills/spin/SKILL.md");
      const referencePath = join(project, ".agents/skills/spin/references/components.md");
      const missingPath = join(project, ".agents/skills/spin/references/primitives.md");
      const extraPath = join(project, ".agents/skills/spin/extra.md");
      writeFileSync(skillPath, "team edited skill\n");
      writeFileSync(referencePath, "team edited reference\n");
      rmSync(missingPath);
      writeFileSync(extraPath, "extra team content\n");
      const manifestBefore = readFileSync(
        join(project, ".agents/skills/spin", SKILL_MANIFEST_FILENAME),
        "utf8",
      );

      const status = await projectSkillStatus(project);
      const entry = status.dirs.find((d) => d.dir === ".agents/skills");
      assert(entry !== undefined);
      deepStrictEqual(entry.state, "modified");
      deepStrictEqual(entry.files.find((file) => file.path === "SKILL.md")?.state, "modified");
      deepStrictEqual(entry.files.find((file) => file.path === "references/components.md")?.state, "modified");
      deepStrictEqual(entry.files.find((file) => file.path === "references/primitives.md")?.state, "missing");

      const refused = await installProjectSkills({ root: project, skillDir: ".agents/skills" });
      deepStrictEqual(refused.written, []);
      assert(refused.error !== null);
      assert.match(refused.error, /local changes/);
      assert.match(refused.error, /SKILL\.md/);
      assert.match(refused.error, /references\/components\.md/);
      assert.match(refused.error, /references\/primitives\.md/);
      assert.match(refused.error, /refusing to overwrite/);
      deepStrictEqual(readFileSync(skillPath, "utf8"), "team edited skill\n");
      deepStrictEqual(readFileSync(referencePath, "utf8"), "team edited reference\n");
      const afterRefusal = await projectSkillStatus(project);
      const afterEntry = afterRefusal.dirs.find((d) => d.dir === ".agents/skills");
      assert(afterEntry !== undefined);
      deepStrictEqual(afterEntry.state, "modified");
      deepStrictEqual(
        afterEntry.files.find((file) => file.path === "references/primitives.md")?.state,
        "missing",
      );
      deepStrictEqual(readFileSync(extraPath, "utf8"), "extra team content\n");
      deepStrictEqual(
        readFileSync(join(project, ".agents/skills/spin", SKILL_MANIFEST_FILENAME), "utf8"),
        manifestBefore,
      );
    } finally {
      rmSync(project, { recursive: true, force: true });
    }
  });

  it("leaves unmarked legacy and neighboring team-authored skills unmanaged", async () => {
    const project = localProject();
    try {
      const base = join(project, ".agents/skills");
      mkdirSync(join(base, "spin", "references"), { recursive: true });
      const legacySkill = "# My old spin skill\n";
      const legacyReference = "# Old reference\n";
      writeFileSync(join(base, "spin", "SKILL.md"), legacySkill);
      writeFileSync(join(base, "spin", "references", "components.md"), legacyReference);
      mkdirSync(join(base, "review"), { recursive: true });
      writeFileSync(join(base, "review", "SKILL.md"), "# Team review skill\n");
      mkdirSync(join(base, "team-brand"), { recursive: true });
      writeFileSync(
        join(base, "team-brand", "SKILL.md"),
        "---\nname: team-brand\ndescription: Team brand review rules\n---\nReview against the team palette.\n",
      );

      const status = await projectSkillStatus(project);
      const entry = status.dirs.find((d) => d.dir === ".agents/skills");
      assert(entry !== undefined);
      deepStrictEqual(entry.state, "unrecognized");
      deepStrictEqual(entry.general, true);
      deepStrictEqual(entry.brandSkill, null);
      deepStrictEqual(entry.installedVersion, null);

      const refused = await installProjectSkills({ root: project, skillDir: ".agents/skills" });
      deepStrictEqual(refused.written, []);
      assert(refused.error !== null);
      assert.match(refused.error, /ownership metadata/);
      deepStrictEqual(readFileSync(join(base, "spin", "SKILL.md"), "utf8"), legacySkill);
      deepStrictEqual(
        readFileSync(join(base, "spin", "references", "components.md"), "utf8"),
        legacyReference,
      );
      deepStrictEqual(readFileSync(join(base, "review", "SKILL.md"), "utf8"), "# Team review skill\n");
      assert(
        readFileSync(join(base, "team-brand", "SKILL.md"), "utf8").includes("Team brand review rules"),
      );
    } finally {
      rmSync(project, { recursive: true, force: true });
    }
  });

  it("supports a custom skill directory and leaves known homes untouched", async () => {
    const project = localProject();
    try {
      const installed = await installProjectSkills({ root: project, skillDir: ".windsurf/skills" });
      deepStrictEqual(installed.error, null);
      const status = await projectSkillStatus(project, ".windsurf/skills");
      deepStrictEqual(status.dirs.find((d) => d.dir === ".windsurf/skills")?.state, "current");
      deepStrictEqual(status.dirs.find((d) => d.dir === ".agents/skills")?.state, "missing");
      const manifest = readManifest(project, ".windsurf/skills") as { version: string };
      manifest.version = "0.0.1";
      writeFileSync(
        join(project, ".windsurf/skills/spin", SKILL_MANIFEST_FILENAME),
        JSON.stringify(manifest, null, 2),
      );
      deepStrictEqual(
        (await projectSkillStatus(project, ".windsurf/skills")).dirs.find(
          (d) => d.dir === ".windsurf/skills",
        )?.state,
        "update-available",
      );
      const refreshed = await installProjectSkills({ root: project, skillDir: ".windsurf/skills" });
      deepStrictEqual(refreshed.error, null);
      deepStrictEqual(
        (await projectSkillStatus(project, ".windsurf/skills")).dirs.find(
          (d) => d.dir === ".windsurf/skills",
        )?.state,
        "current",
      );
    } finally {
      rmSync(project, { recursive: true, force: true });
    }
  });

  it("uses the project-installed @spinjs/dev package and preserves package-consumer scope", async () => {
    const base = mkdtempSync(join(tmpdir(), "spin-skill-package-"));
    const project = join(base, "app");
    try {
      mkdirSync(join(project, "node_modules", "@spinjs", "dev", "skill", "references"), { recursive: true });
      writeFileSync(join(project, "package.json"), JSON.stringify({ type: "module" }));
      writeFileSync(
        join(project, "node_modules", "@spinjs", "dev", "package.json"),
        JSON.stringify({ name: "@spinjs/dev", version: "9.9.9" }),
      );
      writeFileSync(
        join(project, "node_modules", "@spinjs", "dev", "skill", "SKILL.md"),
        "# Packaged skill\n\n## Start with the project\n\nUse `<brand>-ui/primitives` and `<brand>-brand/SKILL.md`.\n",
      );
      writeFileSync(
        join(project, "node_modules", "@spinjs", "dev", "skill", "references", "components.md"),
        "Import \"<brand>-ui/components\"\n",
      );
      const packageSpin = join(base, "kit", "spin");
      mkdirSync(packageSpin, { recursive: true });
      writeFileSync(
        join(project, "spin.ts"),
        `export default { themes: { shop: {} }, brand: "shop", specifierPrefix: "@acme/ui", dsRoot: ${JSON.stringify(packageSpin)} };\n`,
      );

      const before = await projectSkillStatus(project);
      const missing = before.dirs.find((d) => d.dir === ".agents/skills");
      assert(missing !== undefined);
      deepStrictEqual(missing.state, "missing");
      deepStrictEqual(missing.availableVersion, "9.9.9");
      deepStrictEqual(missing.prefix, "@acme/ui");
      deepStrictEqual(missing.brand, "shop");
      deepStrictEqual(missing.brandDir, null);

      const installed = await installProjectSkills({ root: project, skillDir: ".agents/skills" });
      deepStrictEqual(installed.error, null);
      const skill = readFileSync(join(project, ".agents/skills/spin/SKILL.md"), "utf8");
      assert(skill.includes("# Packaged skill"));
      assert(skill.includes("@acme/ui/primitives"));
      assert(skill.includes("shop-brand/SKILL.md"));
      const manifest = readManifest(project) as {
        version: string;
        inputs: Record<string, unknown>;
      };
      deepStrictEqual(manifest.version, "9.9.9");
      deepStrictEqual(manifest.inputs, { prefix: "@acme/ui", brand: "shop", brandDir: null });
      const after = await projectSkillStatus(project);
      deepStrictEqual(after.dirs.find((d) => d.dir === ".agents/skills")?.state, "current");
      deepStrictEqual(
        after.dirs.find((d) => d.dir === ".agents/skills")?.installedVersion,
        "9.9.9",
      );
    } finally {
      rmSync(base, { recursive: true, force: true });
    }
  });

  it("does not choose an arbitrary brand or prefix in a multi-brand project with no selection", async () => {
    const project = mkdtempSync(join(tmpdir(), "spin-skill-multibrand-"));
    try {
      mkdirSync(join(project, "spin", "amber"), { recursive: true });
      mkdirSync(join(project, "spin", "zebra"), { recursive: true });
      writeFileSync(join(project, "package.json"), JSON.stringify({ type: "module" }));
      writeFileSync(
        join(project, "spin", "amber", "tokens.json"),
        JSON.stringify(designLanguages.minimal),
      );
      writeFileSync(
        join(project, "spin", "zebra", "tokens.json"),
        JSON.stringify(designLanguages.minimal),
      );
      const status = await projectSkillStatus(project);
      const missing = status.dirs.find((d) => d.dir === ".agents/skills");
      assert(missing !== undefined);
      deepStrictEqual(missing.state, "missing");
      deepStrictEqual(missing.prefix, null);
      deepStrictEqual(missing.brand, null);
      deepStrictEqual(missing.brandDir, null);
      deepStrictEqual(await renderBrandSkill(project), null);

      const installed = await installProjectSkills({ root: project, skillDir: ".agents/skills" });
      deepStrictEqual(installed.error, null);
      deepStrictEqual((readManifest(project) as { inputs: unknown }).inputs, {
        prefix: null,
        brand: null,
        brandDir: null,
      });
      deepStrictEqual(
        (await projectSkillStatus(project)).dirs.find((d) => d.dir === ".agents/skills")?.state,
        "current",
      );
    } finally {
      rmSync(project, { recursive: true, force: true });
    }
  });

  it("plans the same managed files that installation writes", async () => {
    const project = localProject();
    try {
      const planned = await planProjectSkills({
        root: project,
        skillDir: ".windsurf/skills",
        general: true,
        prefix: "acme-ui",
        brand: "acme",
        brandDir: "spin/acme",
      });
      deepStrictEqual(planned.error, null);
      const installed = await installProjectSkills({ root: project, skillDir: ".windsurf/skills" });
      deepStrictEqual(installed.error, null);
      deepStrictEqual(planned.written, installed.written);
      for (const file of planned.files) {
        deepStrictEqual(readFileSync(file.file, "utf8"), file.content);
      }
    } finally {
      rmSync(project, { recursive: true, force: true });
    }
  });
});
