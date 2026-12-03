import { test } from "bun:test";
import { deepStrictEqual } from "node:assert/strict";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { writeProjectComponentsDts } from "./components.ts";

/**
 * The component types a project is written in: the frameworks its manifest
 * spends, and nothing else.
 *
 * The DOM map always ships; each spent framework gets its own module
 * augmentation beside it. A React project never sees a `solid-js` module
 * it did not install, and a project whose manifest names no framework
 * falls back to React and Solid.
 */

/** A project root with a manifest and one component. */
async function project(manifest: Record<string, unknown>): Promise<string> {
  const root = await mkdtemp(join(tmpdir(), "spin-dts-"));
  await mkdir(join(root, "src"), { recursive: true });
  await mkdir(join(root, "spin", "components", "greet"), { recursive: true });
  await writeFile(join(root, "package.json"), JSON.stringify(manifest));
  await writeFile(join(root, "spin", "components", "greet", "basic.spin"), "<button>Hi</button>\n");
  return root;
}

function declaredModules(dts: string): string[] {
  return [...dts.matchAll(/^declare module "([^"]+)" \{/gm)].map((m) => m[1]!);
}

test("a React project is typed for React, not Solid", async () => {
  const root = await project({
    name: "probe",
    dependencies: { react: "^19.0.0" },
  });
  await writeProjectComponentsDts(root);
  const dts = await readFile(join(root, "src", "spin-components.d.ts"), "utf8");
  deepStrictEqual(declaredModules(dts), ["react"]);
  deepStrictEqual(dts.includes("HTMLElementTagNameMap"), true);
});

test("a Solid project keeps its Solid JSX", async () => {
  const root = await project({
    name: "probe",
    dependencies: { "solid-js": "^1.9.3" },
  });
  await writeProjectComponentsDts(root);
  const dts = await readFile(join(root, "src", "spin-components.d.ts"), "utf8");
  deepStrictEqual(declaredModules(dts), ["solid-js"]);
});

test("a Solid 2 project is typed for @solidjs/web", async () => {
  const root = await project({
    name: "probe",
    dependencies: { "solid-js": "^2.0.0-rc.21" },
    devDependencies: { "@solidjs/web": "2.0.0-rc.21" },
  });
  await writeProjectComponentsDts(root);
  const dts = await readFile(join(root, "src", "spin-components.d.ts"), "utf8");
  deepStrictEqual(declaredModules(dts), ["@solidjs/web/jsx-runtime"]);
});

test("a manifest that names no framework falls back to React and Solid", async () => {
  const root = await project({ name: "probe" });
  await writeProjectComponentsDts(root);
  const dts = await readFile(join(root, "src", "spin-components.d.ts"), "utf8");
  deepStrictEqual(declaredModules(dts), ["react", "solid-js"]);
});

test("generated declarations resolve virtual imports and project element types", async () => {
  const root = await project({ name: "probe", dependencies: { react: "^19.0.0" } });
  try {
    await writeProjectComponentsDts(root);
    await writeFile(
      join(root, "src", "main.ts"),
      [
        'import "spin/styles.css";',
        'import "spin.css";',
        'import "uno.css";',
        'import "spin/components";',
        'import "./greet.spin";',
        'const element = document.createElement("probe-greet-basic");',
        "const cls: string | undefined = element.class;",
        "",
      ].join("\n"),
    );
    await writeFile(
      join(root, "tsconfig.json"),
      JSON.stringify({
        compilerOptions: {
          module: "ESNext",
          moduleResolution: "Bundler",
          target: "ES2022",
          strict: true,
          noEmit: true,
          noUncheckedSideEffectImports: true,
          types: [],
        },
        include: ["src"],
      }),
    );
    const child = Bun.spawn(
      [join(import.meta.dir, "../../../../node_modules/.bin/tsc"), "-p", root],
      { stdout: "pipe", stderr: "pipe" },
    );
    const [code, stdout, stderr] = await Promise.all([
      child.exited,
      new Response(child.stdout).text(),
      new Response(child.stderr).text(),
    ]);
    deepStrictEqual(code, 0, stdout + stderr);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
