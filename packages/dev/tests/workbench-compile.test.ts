import { test } from "bun:test";
import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { installNativeOxcParser } from "@spinjs/spinnaret/node-parser";
import { compileProjectSnapshot } from "../src/workbench/compile.ts";

installNativeOxcParser();

test("compileProjectSnapshot publishes ui() token reads", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-workbench-compile-"));
  try {
    await mkdir(join(root, "src"), { recursive: true });
    await writeFile(
      join(root, "spin.ts"),
      `export default { themes: { minimal: { $extends: "minimal" } } };\n`,
    );
    await writeFile(
      join(root, "src/main.ts"),
      [
        `import { ui } from "@spinjs/spinnaret";`,
        `import { tokens } from "minimal-ui/tokens";`,
        `export const a = ui({ color: tokens.color.primary });`,
        ``,
      ].join("\n"),
    );
    const first = await compileProjectSnapshot(root);
    const read = first.reads.find(
      (entry) => entry.file === "src/main.ts" && entry.token === "color.primary",
    );
    assert.ok(read, "the ui() token call is published as a read");
    assert.equal(read.variable, "--color-primary");
    assert.deepEqual(Object.keys(first.themes), ["minimal"]);
    const second = await compileProjectSnapshot(root);
    assert.ok(
      second.reads.some((entry) => entry.token === "color.primary"),
      "a second compile still reads the same call",
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}, 30_000);
