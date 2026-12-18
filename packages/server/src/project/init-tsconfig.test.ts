import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { test } from "bun:test";
import { deepStrictEqual, match } from "node:assert/strict";
import { initProject } from "../../src/project/service.ts";

/** A greenfield root: an empty temp directory. */
async function fixture(): Promise<string> {
  return await mkdtemp(join(tmpdir(), "spin-init-tsconfig-"));
}

test("init scaffolds a tsconfig wiring brand module types", async () => {
  const dir = await fixture();
  try {
    const result = await initProject({
      root: dir,
      name: "acme",
      language: "minimal",
      bundler: "vite",
      linter: "none",
    });
    deepStrictEqual(result.error, null);
    const config = JSON.parse(await readFile(join(dir, "tsconfig.json"), "utf8")) as {
      compilerOptions: { paths: Record<string, string[]>; types?: string[] };
      include: string[];
    };
    match(
      JSON.stringify(config.compilerOptions.paths),
      /acme-ui\/primitives.*spin\/primitives\/index\.ts/,
    );
    deepStrictEqual(config.compilerOptions.types, ["vite/client"]);
    deepStrictEqual(config.include.includes("src"), true);
    deepStrictEqual(
      config.include.some((entry) => entry.includes("*.d.ts")),
      true,
    );
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("init leaves an existing tsconfig untouched", async () => {
  const dir = await fixture();
  try {
    const existing = '{\n  "compilerOptions": { "strict": false }\n}\n';
    await writeFile(join(dir, "tsconfig.json"), existing, "utf8");
    const result = await initProject({
      root: dir,
      name: "acme",
      language: "minimal",
      bundler: "vite",
      linter: "none",
    });
    deepStrictEqual(result.error, null);
    deepStrictEqual(await readFile(join(dir, "tsconfig.json"), "utf8"), existing);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
