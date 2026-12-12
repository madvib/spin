import { test } from "bun:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { resolveIncludes, transformMarkup } from "./compiler/transform.ts";

const CONTROLLER_DIRS = ["accordion", "dialog", "drawer", "field-group", "hover-card", "popover", "tooltip"] as const;

for (const dir of CONTROLLER_DIRS) {
  const files = readdirSync(new URL(`./${dir}/examples/`, import.meta.url))
    .filter((file) => file.endsWith(".spin"))
    .sort();
  for (const file of files) {
    test(`${dir}/${file} compiles through the spin transform`, async () => {
      const src = readFileSync(new URL(`./${dir}/examples/${file}`, import.meta.url), "utf8");
      const tag = `${dir}-${file.replace(".spin", "")}`;
      const id = `/virtual/${tag}.spin?spin-component`;
      const resolved = await resolveIncludes(src, id, async (rel: string) => {
        return readFileSync(new URL(`./${dir}/examples/${rel.replace(/^\.\//, "")}`, import.meta.url), "utf8");
      });
      const code = transformMarkup(resolved, {
        id,
        tag,
        actions: { imports: "", entries: [] },
      });
      assert.ok(code.length > 0, `${file} emits a module`);
      assert.ok(code.includes(tag), `${file} registers ${tag}`);
    });
  }
}
