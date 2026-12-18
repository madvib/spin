/**
 * Regenerates the fast codegen outputs and fails if any committed file
 * differs. Build-regenerated files (docs/studio declarations, hover map)
 * are covered by the tree-clean step that follows the builds in CI.
 */

import { execFileSync } from "node:child_process";
import { join } from "node:path";

const ROOT = join(import.meta.dir, "../..");

const GENERATORS: readonly (readonly [string, string[]])[] = [
  ["packages/primitives", ["bun", "run", "codegen"]],
  ["packages/theme", ["bun", "run", "types"]],
  ["packages/theme", ["bun", "run", "schema"]],
  ["packages/theme", ["bun", "run", "brand-schema"]],
];

const GENERATED: readonly string[] = [
  "packages/primitives/src/primitive-sources.ts",
  "packages/primitives/src/primitives/registry.gen.ts",
  "packages/theme/src/tokens.ts",
  "packages/theme/src/theme-types.d.ts",
  "packages/theme/schema.json",
  "packages/theme/brand.schema.json",
];

for (const [cwd, command] of GENERATORS) {
  execFileSync(command[0]!, command.slice(1), { cwd: join(ROOT, cwd), stdio: "inherit" });
}

const drifted = execFileSync("git", ["diff", "--name-only", "--", ...GENERATED], {
  cwd: ROOT,
  encoding: "utf8",
}).trim();

if (drifted !== "") {
  console.error(`codegen:check: generated files are stale:\n${drifted}`);
  console.error("Run the generators and commit the result.");
  process.exit(1);
}

console.log(`codegen:check: ${GENERATED.length} generated files fresh`);
