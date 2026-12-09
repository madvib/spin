import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "bun:test";
import assert, { deepStrictEqual } from "node:assert/strict";
import { candidatesIn } from "../src/generated.ts";
import { judgedRoot } from "../src/provider.ts";
import { projectRootFor } from "../src/project.ts";

/**
 * The generated vocabulary is resolved per scope, never walked to.
 *
 * The resolver answers for the candidates it is given — the tokens a
 * linted file wears — and caches them per project root. The scope a
 * linter warms is the scope it was asked to lint: the command line's own
 * paths. The tree around those paths is never read.
 */

test("a file under the tool's tree is rooted at its own spin directory", async () => {
  const probe = join(process.cwd(), `.tmp-ceiling-${process.pid}`);
  try {
    await mkdir(join(probe, "spin", "acme"), { recursive: true });
    await writeFile(
      join(probe, "spin", "acme", "tokens.json"),
      JSON.stringify({ color: { primary: { $value: "#c8102e" } } }),
    );
    await mkdir(join(probe, "spin", "src"), { recursive: true });
    await writeFile(join(probe, "spin", "src", "page.tsx"), "export const x = 1;\n");
    deepStrictEqual(
      projectRootFor(join(probe, "spin", "src", "page.tsx")),
      probe,
    );
  } finally {
    await rm(probe, { recursive: true, force: true });
  }
});

test("a file outside the tool's tree walks unbounded, as before", async () => {
  const outer = await mkdtemp(join(tmpdir(), "spin-"));
  try {
    await mkdir(join(outer, "spin", "acme"), { recursive: true });
    await writeFile(
      join(outer, "spin", "acme", "tokens.json"),
      JSON.stringify({ color: { primary: { $value: "#c8102e" } } }),
    );
    await mkdir(join(outer, "spin", "src"), { recursive: true });
    await writeFile(join(outer, "spin", "src", "page.tsx"), "export const x = 1;\n");
    deepStrictEqual(
      projectRootFor(join(outer, "spin", "src", "page.tsx")),
      outer,
    );
  } finally {
    await rm(outer, { recursive: true });
  }
});

test("warming reads classes from quoted and template arms alike", async () => {
  // The rules read an AST, so `className={cond ? 'a' : `b ${x}`}` reports
  // both arms; the warmer must ask about both too, or the vocabulary it
  // builds cannot vouch for a class the rules plainly see.
  const root = await mkdtemp(join(tmpdir(), "spin-"));
  try {
    await mkdir(join(root, "src"));
    const file = join(root, "src", "arms.tsx");
    await writeFile(
      file,
      `export function A({ on, extra }: { on: boolean; extra?: string }) {\n` +
        `  return <div className={on ? "max-h-[85vh] overflow-y-auto" : \`max-h-[70vh] overflow-y-auto \${extra ?? "h-[24rem]"}\`} />;\n` +
        `}\n`,
    );
    const seen = await candidatesIn([file]);
    assert(
      seen.has("max-h-[85vh]") && seen.has("max-h-[70vh]") && seen.has("h-[24rem]"),
      `quoted, template, and nested-quoted arms are candidates, saw: ${[...seen].sort().join(", ")}`,
    );
  } finally {
    await rm(root, { recursive: true });
  }
});
