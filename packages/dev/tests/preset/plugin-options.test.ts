import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { test } from "bun:test";
import assert from "node:assert/strict";
import { spin } from "../../src/plugin/plugin.ts";
import { designLanguages } from "@spinjs/theme";

type ViteOptions = {
  configResolved?: (config: { root: string; command: string }) => void;
  resolveId?: (id: string) => string | null | Promise<string | null>;
  load?: (id: string) => string | null | Promise<string | null>;
};

async function stylesheetStage(
  stages: readonly ViteOptions[],
): Promise<ViteOptions> {
  for (const stage of stages) {
    if ((await stage.resolveId?.("spin/styles.css")) != null) return stage;
  }
  return stages[0]!;
}


test("spin.ts themes serve beside disk brands", async () => {
  const root = await mkdtemp(join(import.meta.dir, ".tmp-"));
  try {
    await mkdir(join(root, "src"));
    await mkdir(join(root, "spin"));
    await writeFile(
      join(root, "src", "index.html"),
      '<div>hi</div>\n',
      "utf8",
    );
    await mkdir(join(root, "spin", "disk"));
    await writeFile(
      join(root, "spin", "disk", "tokens.json"),
      JSON.stringify(designLanguages.minimal),
      "utf8",
    );
    await writeFile(
      join(root, "spin.ts"),
      `export default { themes: { brand: { $extends: "editorial" } } };\n`,
      "utf8",
    );
    const stages = spin.vite({
      content: { filesystem: [`${root}/src/**/*.html`] },
    }) as unknown as ViteOptions[];
    const plugin = await stylesheetStage(stages);
    plugin.configResolved?.({ root, command: "serve" });
    const id = await plugin.resolveId!("spin/styles.css");
    assert(id);
    const css = await plugin.load!(id);
    assert(
      typeof css === "string" && css.includes('data-theme="brand"'),
      "the integration theme is served",
    );
    assert(
      typeof css === "string" && css.includes('data-theme="disk"'),
      "the disk theme serves beside it",
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("extends layers the brand under the local disk, fork by name", async () => {
  const root = await mkdtemp(join(import.meta.dir, ".tmp-"));
  try {
    await mkdir(join(root, "src"));
    await mkdir(join(root, "spin"));
    await writeFile(
      join(root, "src", "index.html"),
      '<div>hi</div>\n',
      "utf8",
    );
    await writeFile(
      join(root, "src", "app.ts"),
      'import { ui } from "@spinjs/spinnaret";\nimport { tokens } from "brand-ui/tokens";\nexport const a = ui({ color: tokens.color.primary });\n',
      "utf8",
    );
    const fork = JSON.parse(JSON.stringify(designLanguages.editorial)) as Record<
      string,
      unknown
    >;
    ((fork["color"] as Record<string, unknown>)["primary"] as Record<string, unknown>)["$value"] = "#123456";
    await mkdir(join(root, "spin", "brand"));
    await writeFile(join(root, "spin", "brand", "tokens.json"), JSON.stringify(fork), "utf8");
    await mkdir(join(root, "spin", "local"), { recursive: true });
    await writeFile(
      join(root, "spin", "local", "tokens.json"),
      JSON.stringify(designLanguages.minimal),
      "utf8",
    );
    await writeFile(
      join(root, "spin.ts"),
      `export default { themes: { brand: { $extends: "editorial" } } };\n`,
      "utf8",
    );
    const stages = spin.vite({
      content: { filesystem: [`${root}/src/**/*.html`, `${root}/src/**/*.ts`] },
    }) as unknown as ViteOptions[];
    const plugin = await stylesheetStage(stages);
    plugin.configResolved?.({ root, command: "serve" });
    const id = await plugin.resolveId!("spin/styles.css");
    assert(id);
    const css = await plugin.load!(id);
    assert(typeof css === "string", "the sheet generates");
    assert(
      css.includes('data-theme="brand"') && css.includes('data-theme="local"'),
      "the brand and the local-only theme are both served",
    );
    assert(
      css.includes("#123456"),
      "the local fork wins over the brand document",
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});



test("a code file inside the themes directory is warned about, not compiled", async () => {
  const root = await mkdtemp(join(import.meta.dir, ".tmp-"));
  try {
    await mkdir(join(root, "src"));
    await mkdir(join(root, "spin", "local"), { recursive: true });
    await writeFile(
      join(root, "src", "index.html"),
      '<div>hi</div>\n',
      "utf8",
    );
    await writeFile(
      join(root, "spin", "local", "tokens.json"),
      JSON.stringify(designLanguages.minimal),
      "utf8",
    );
    await writeFile(join(root, "spin", "theme.ts"), "export const x = 1;\n", "utf8");
    const stages = spin.vite({
      content: { filesystem: [`${root}/src/**/*.html`] },
    }) as unknown as ViteOptions[];
    const plugin = await stylesheetStage(stages);
    plugin.configResolved?.({ root, command: "build" });
    const id = await plugin.resolveId!("spin/styles.css");
    assert(id);
    const warnings: string[] = [];
    const warn = console.warn;
    console.warn = (line: string) => void warnings.push(String(line));
    try {
      const css = await plugin.load!(id);
      assert(typeof css === "string", "the sheet still generates");
    } finally {
      console.warn = warn;
    }
    assert(
      warnings.some((line) => line.includes("theme.ts") && line.includes("code inside the themes directory")),
      `the foreign file was not named: ${warnings.join("\n")}`,
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
