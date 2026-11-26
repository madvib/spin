import { test } from "bun:test";
import { deepStrictEqual } from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spinComponentsStage } from "./components-compiler.ts";

test("custom actions resolve under camelCase and kebab-case names", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-actions-"));
  try {
    await writeFile(join(root, "package.json"), JSON.stringify({ name: "actions-fixture" }));
    await mkdir(join(root, "spin/components/actions"), { recursive: true });
    await writeFile(
      join(root, "spin/components/demo.spin"),
      `<div use:mark-busy={{ busy: true }}></div>`,
    );
    await writeFile(
      join(root, "spin/components/actions/mark-busy.action.ts"),
      `export const markBusy = createAction<{ busy: boolean }>((node, param) => { node.setAttribute("aria-busy", String(param.busy)); return {}; });\n`,
    );
    const stage = spinComponentsStage({ prefix: "app" }) as unknown as {
      vite: { configResolved: (config: { root: string }) => void };
      transform: (source: string, id: string) => Promise<{ code: string } | undefined>;
    };
    stage.vite.configResolved({ root });
    const result = await stage.transform(
      `<div use:mark-busy={{ busy: true }}></div>`,
      join(root, "spin/components/demo.spin") + "?spin-component",
    );
    const code = typeof result === "object" && result !== null && "code" in result
      ? String((result as { code: unknown }).code)
      : "";
    deepStrictEqual(code.includes(`"markBusy":`), true);
    deepStrictEqual(code.includes(`"mark-busy":`), true);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
