/**
 * Repository gates behind one door. Implementations live in
 * `scripts/checks/` and run as subprocesses, unchanged; this file only
 * routes. `all` runs the CI trio (class, recipe, script). Root command
 * names (`check`, `lint:ox`, `codegen:check`, `test:coverage`) are
 * unchanged — they point here now.
 */

import { resolve } from "node:path";
import { writeProjectBrandTypes, writeProjectComponentsDts } from "@spinjs/server/project";
import { primitiveCustomTags } from "@spinjs/primitives/contracts";

const FILES: Record<string, string> = {
  architecture: "architecture.ts",
  class: "class-check.ts",
  codegen: "codegen-check.ts",
  coverage: "coverage-gate.ts",
  recipe: "recipe-check.ts",
  script: "script-check.ts",
};

async function runGate(file: string): Promise<number> {
  const proc = Bun.spawn(["bun", "run", resolve(import.meta.dir, "checks", file)], {
    stdout: "inherit",
    stderr: "inherit",
  });
  return proc.exited;
}

async function main(): Promise<void> {
  const name = process.argv[2] ?? "";
  if (name === "app-types") {
    await Promise.all(
      ["docs", "studio", "reference"].map(async (app) => {
        const root = resolve(import.meta.dir, "../apps", app);
        await writeProjectBrandTypes(root);
        await writeProjectComponentsDts(root, { primitiveTags: primitiveCustomTags() });
      }),
    );
    return;
  }
  const names = name === "all" ? ["class", "recipe", "script"] : [name];
  for (const gateName of names) {
    const file = FILES[gateName];
    if (file === undefined) {
      process.stderr.write(
        `usage: checks.ts <all|app-types|${Object.keys(FILES).join("|")}>\n`,
      );
      process.exit(2);
    }
    const code = await runGate(file);
    if (code !== 0) process.exit(code);
  }
}

if (import.meta.main) await main();
