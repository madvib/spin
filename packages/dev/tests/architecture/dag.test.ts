import { test } from "bun:test";
import { deepStrictEqual, rejects } from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { browserDependencies } from "../../../../scripts/checks/architecture.ts";

test("a browser consumer can use shared types but cannot load a server dependency through a re-export", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-browser-"));
  try {
    await writeFile(
      join(root, "control.tsx"),
      'import type { Stats } from "node:fs"; export const view = (s: Stats) => <span>{s.size}</span>;',
    );
    await writeFile(join(root, "panel.ts"), 'export * from "./control.tsx";');
    await writeFile(join(root, "tool.ts"), 'export const open = () => import("./panel.ts");');
    deepStrictEqual(await browserDependencies(root, ["tool.ts"]), [
      "control.tsx",
      "panel.ts",
      "tool.ts",
    ]);
    await writeFile(
      join(root, "control.tsx"),
      'export { readFile as load } from "node:fs/promises";',
    );
    await rejects(browserDependencies(root, ["tool.ts"]), /control\.tsx.*node:fs/);
    await rejects(browserDependencies(root, ["missing.ts"]), /missing\.ts/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
