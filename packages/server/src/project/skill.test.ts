import assert, { deepStrictEqual } from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { installProjectSkills, projectSkillStatus, renderBrandSkill } from "./skill.ts";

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
    deepStrictEqual(claude, {
      dir: ".claude/skills",
      general: true,
      brandSkill: "acme-brand",
    });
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

});
