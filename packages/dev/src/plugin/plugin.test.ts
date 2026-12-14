import assert from "node:assert";
import { mkdtemp, mkdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { designLanguages, type ThemeDocument } from "@spinjs/theme";
import { spin } from "./plugin.ts";
import { projectThemes } from "./project-sources.ts";
import { loadProjectBrand } from "@spinjs/server/project";
/** A brand document and a local fork. The merge does not read them; one has to win. */
const brandDoc = {
  color: { $type: "color", primary: { $value: "#111111" } },
} as unknown as ThemeDocument;
const fork = {
  color: { $type: "color", primary: { $value: "#123456" } },
} as unknown as ThemeDocument;

describe("the themes a project serves", () => {
  it("serves the brand layer when the project has no files of its own", () => {
    assert.deepEqual(projectThemes({ halide: brandDoc }, {}), {
      halide: brandDoc,
    });
  });

  it("serves nothing when neither layer names a theme", () => {
    assert.deepEqual(projectThemes({}, {}), {});
  });

  it("forks a brand theme when a local file carries its name", () => {
    const served = projectThemes({ halide: brandDoc }, { halide: fork });
    assert.deepEqual(served.halide, fork);
  });

  it("keeps local-only names beside the brand", () => {
    const served = projectThemes({ halide: brandDoc }, { acme: fork });
    assert.deepEqual(served.halide, brandDoc);
    assert.deepEqual(served.acme, fork);
  });
});

describe("the themes a directory holds", () => {
  /** A root with a local theme. */
  async function fixture(): Promise<string> {
    const root = await mkdtemp(join(tmpdir(), "spin-disk-"));
    await mkdir(join(root, "spin"), { recursive: true });
    await writeFile(
      join(root, "package.json"),
      JSON.stringify({ name: "probe" }),
    );
    const doc = JSON.stringify({
      $extends: "minimal",
      color: { $type: "color", primary: { $value: "#123456" } },
    });
    await mkdir(join(root, "spin", "local"));
    await writeFile(join(root, "spin", "local", "tokens.json"), doc);
    return root;
  }

  it("reads the local directory by stem", async () => {
    const root = await fixture();
    const facets = await loadProjectBrand(root);
    assert.deepEqual(Object.keys(facets.themes), ["local"]);
  });

  it("refuses a specifier with the redirect to extends", async () => {
    const root = await fixture();
    await assert.rejects(
      loadProjectBrand(root, "@acme/kit/themes"),
      /shared trees arrive through extends, not paths: '@acme\/kit\/themes'/,
    );
  });
});

describe("icon strings generate no CSS", () => {
  it("reports an icon class with no generating call", async () => {
    const root = await mkdtemp(join(tmpdir(), "spin-icons-"));
    await mkdir(join(root, "spin"), { recursive: true });
    await writeFile(
      join(root, "package.json"),
      JSON.stringify({ name: "probe" }),
    );
    await mkdir(join(root, "spin", "local"));
    await writeFile(join(root, "spin", "local", "tokens.json"), JSON.stringify(designLanguages.minimal));
    await writeFile(
      join(root, "index.html"),
      '<span class="i-lucide-folder"></span>',
    );
    const stages = spin.vite() as unknown as Array<{
      configResolved?: (config: { root: string; command: string }) => void;
      buildStart?: () => Promise<void> | void;
      resolveId?: (id: string) => string | null | Promise<string | null>;
      load?: (id: string) => string | null | Promise<string | null>;
    }>;
    let stage = undefined as undefined | (typeof stages)[number];
    for (const candidate of stages) {
      await candidate.configResolved?.({ root, command: "build" });
      await candidate.buildStart?.();
      if ((await candidate.resolveId?.("local-ui/styles.css")) != null) {
        stage = candidate;
        break;
      }
    }
    if (stage === undefined) throw new Error("spin.vite() returned no stylesheet stage");
    const id = await stage.resolveId?.("local-ui/styles.css");
    if (id === null || id === undefined) throw new Error("stylesheet stage claims no id");
    // Glyphs come from icon() calls now: the string has no generating
    // call, so the gate reports it instead of emitting it.
    await assert.rejects(
      async () => await stage.load?.(id),
      /i-lucide-folder.*generates no CSS/,
    );
  });
});
