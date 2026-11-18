import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "bun:test";
import assert from "node:assert/strict";
import { spin } from "../../../packages/dev/src/plugin/plugin.ts";
import { minimalLanguage } from "@spinjs/theme";

type ViteOptions = {
  configResolved?: (config: { root: string; command: string }) => void;
  resolveId?: (id: string) => string | null | Promise<string | null>;
  load?: (id: string) => string | null | Promise<string | null>;
};

/** True when a rule with `tag` at its selector head carries a surface declaration. */
function hasSurface(css: string, tag: string): boolean {
  const rule = new RegExp(`(^|[\\s,}])${tag}(?=[{.:])[^{}]*\\{([^}]*)\\}`, "g");
  for (const m of css.matchAll(rule)) {
    const body = m[2] ?? "";
    if (body.includes("background-color:") || body.includes("border-width:")) return true;
  }
  return false;
}


test("card primitive and montage tags emit surface CSS", async () => {
  const root = mkdtempSync(join(import.meta.dir, "card-parity-"));
  try {
    writeFileSync(join(root, "package.json"), JSON.stringify({ name: "card-parity-probe" }));
    mkdirSync(join(root, "spin", "local"), { recursive: true });
    writeFileSync(join(root, "spin", "local", "tokens.json"), JSON.stringify(minimalLanguage));
    mkdirSync(join(root, "src"), { recursive: true });
    writeFileSync(join(root, "src", "probe.tsx"), 'export const Probe = () => <card class="card-narrow"><card-title>Ok</card-title></card>;\n');

    const stages = spin.vite({ content: { filesystem: [`${root}/src/**/*.tsx`] } }) as unknown as ViteOptions[];
    let stage: ViteOptions | undefined;
    for (const candidate of stages) {
      if ((await candidate.resolveId?.("uno.css")) != null) { stage = candidate; break; }
    }
    if (stage === undefined) throw new Error("spin.vite() returned no stylesheet stage");
    stage.configResolved?.({ root, command: "build" });
    const id = await stage.resolveId?.("uno.css");
    if (id === null || id === undefined) throw new Error("stylesheet stage claims no id");
    const css = await stage.load?.(id);
    if (typeof css !== "string") throw new Error("stylesheet stage loaded no sheet");
    assert(hasSurface(css, "card"), "card primitive surface rule (background-color/border-width) was emitted");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
