import { test } from "bun:test";
import { deepStrictEqual, rejects, strictEqual } from "node:assert/strict";
import { mkdtemp, mkdir, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { writeNewProjectComponent, writeProjectComponentsDts } from "./components.ts";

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
async function project(
  manifest: Record<string, unknown>,
  options: { readonly theme?: boolean } = {},
): Promise<string> {
  const root = await mkdtemp(join(tmpdir(), "spin-dts-"));
  await mkdir(join(root, "src"), { recursive: true });
  await mkdir(join(root, "spin", "components", "greet"), { recursive: true });
  await writeFile(join(root, "package.json"), JSON.stringify(manifest));
  await writeFile(join(root, "spin", "components", "greet", "basic.spin"), "<button>Hi</button>\n");
  if (options.theme === true) {
    await mkdir(join(root, "spin", "probe"), { recursive: true });
    await writeFile(
      join(root, "spin", "probe", "tokens.json"),
      JSON.stringify({
        $extends: "minimal",
        brand: { signature: { $type: "color", $value: "#b02a1e" } },
      }),
    );
  }
  return root;
}

function declaredModules(dts: string): string[] {
  return [...dts.matchAll(/^declare module "([^"]+)"/gm)].map((m) => m[1]!);
}

async function componentProject(): Promise<string> {
  return project({ name: "probe" }, { theme: true });
}

const MODE_PICKER = `<script lang="ts">
import { icon } from "@spinjs/spinnaret/runtime";
</script>
<span class={icon("monitor")}></span>
<span class={icon("sun")}></span>
<span class={icon("moon")}></span>
`;

test("a copied component maps the icons it uses that the brand does not serve", async () => {
  const root = await componentProject();
  try {
    await writeNewProjectComponent(root, "spin/components/mode-picker/basic.spin", MODE_PICKER);
    const icons = JSON.parse(await readFile(join(root, "spin", "probe", "icons.json"), "utf8"));
    deepStrictEqual(icons, { icons: { monitor: "lucide:monitor" } });
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("an existing brand mapping wins and every other entry is kept", async () => {
  const root = await componentProject();
  try {
    const file = join(root, "spin", "probe", "icons.json");
    await writeFile(file, JSON.stringify({
      $extends: "minimal",
      library: "ph",
      icons: { monitor: "ph:desktop", keep: "lucide:star" },
    }));
    await writeNewProjectComponent(
      root,
      "spin/components/color-picker/basic.spin",
      `<span class={icon("monitor")}></span><span class={icon("pipette")}></span>`,
    );
    const document = JSON.parse(await readFile(file, "utf8"));
    deepStrictEqual(document.icons, {
      monitor: "ph:desktop",
      keep: "lucide:star",
      pipette: "lucide:pipette",
    });
    strictEqual(document.library, "ph");
    strictEqual(document.$extends, "minimal");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("an icon a parent brand maps is not re-owned by the child", async () => {
  const root = await componentProject();
  try {
    const child = join(root, "spin", "probe", "icons.json");
    await writeFile(child, JSON.stringify({ $extends: "base" }));
    await mkdir(join(root, "spin", "base"), { recursive: true });
    await writeFile(join(root, "spin", "base", "icons.json"), JSON.stringify({ icons: { monitor: "lucide:monitor" } }));
    await writeNewProjectComponent(root, "spin/components/mode-picker/basic.spin", MODE_PICKER);
    deepStrictEqual(JSON.parse(await readFile(child, "utf8")), { $extends: "base" });
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("a copy can be retried after correcting a malformed brand map", async () => {
  const root = await componentProject();
  try {
    const file = join(root, "spin", "probe", "icons.json");
    await writeFile(file, "null");
    await rejects(
      writeNewProjectComponent(root, "spin/components/mode-picker/basic.spin", MODE_PICKER),
      /expected a JSON object/,
    );
    strictEqual(await readFile(file, "utf8"), "null");
    await writeFile(file, "{}");
    await writeNewProjectComponent(root, "spin/components/mode-picker/basic.spin", MODE_PICKER);
    strictEqual(JSON.parse(await readFile(file, "utf8")).icons.monitor, "lucide:monitor");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("the declared brand owns the added icons", async () => {
  const root = await componentProject();
  try {
    await writeFile(
      join(root, "spin.ts"),
      'export default { themes: { alpha: { $extends: "minimal" }, zeta: { $extends: "minimal" } }, brand: "zeta" };\n',
    );
    await mkdir(join(root, "spin", "zeta"), { recursive: true });
    const zeta = join(root, "spin", "zeta", "icons.json");
    await writeFile(zeta, JSON.stringify({ icons: { keep: "lucide:star" } }));
    await writeNewProjectComponent(root, "spin/components/mode-picker/basic.spin", MODE_PICKER);
    deepStrictEqual(JSON.parse(await readFile(zeta, "utf8")).icons, {
      keep: "lucide:star",
      monitor: "lucide:monitor",
    });
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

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

for (const prefix of ["probe-ui", "@acme/ds"]) {
  test(`src-only projects get the brand and local primitives under ${prefix} before bundling`, async () => {
    const root = await project({ name: "probe" }, { theme: true });
    try {
      const modules = join(import.meta.dir, "../../../../node_modules");
      await symlink(modules, join(root, "node_modules"), "dir");
      if (prefix === "@acme/ds") {
        await writeFile(join(root, "spin.ts"),
          'export default { themes: { probe: { $extends: "minimal" } }, specifierPrefix: "@acme/ds" };\n');
      }
      await writeFile(join(root, "spin/probe/icons.json"), JSON.stringify({ icons: { publish: "upload" } }));
      await mkdir(join(root, "spin/primitives"));
      await writeFile(join(root, "spin/primitives/extra.primitive.ts"),         'import { definePrimitive } from "@spinjs/spin";\n' +
        'export const extra = definePrimitive("extra", { variants: { tone: { quiet: { display: "block" } } } });\n');
      await writeProjectComponentsDts(root);
      await writeFile(join(root, "tsconfig.json"), JSON.stringify({
        compilerOptions: {
          module: "esnext", moduleResolution: "bundler", target: "es2022", types: [],
          strict: true, noEmit: true, skipLibCheck: true, allowImportingTsExtensions: true,
          noUncheckedSideEffectImports: true,
        },
        include: ["src"],
      }));
      await writeFile(join(root, "src/main.ts"), `import "${prefix}/styles.css";
import "${prefix}/components";
import { tokens } from "${prefix}/tokens";
import { icon } from "${prefix}/icons";
import { button, panel, extra } from "${prefix}/primitives";
const classes: string[] = [button({ tone: "primary" }), panel().root, extra({ tone: "quiet" }), icon("publish"), icon("check")];
const paths: string[] = [tokens.brand.signature.token, tokens.color.primary.token];
// @ts-expect-error Local variants are limited to those in the project definition.
extra({ tone: "loud" });
// @ts-expect-error An unknown color is not a token.
tokens.color.missingColor;
// @ts-expect-error An icon must be in the brand map.
icon("typo-icon");
`);
      const child = Bun.spawn([join(modules, ".bin/tsc"), "-p", root], { stdout: "pipe", stderr: "pipe" });
      const [exit, stdout, stderr] = await Promise.all([
        child.exited, new Response(child.stdout).text(), new Response(child.stderr).text(),
      ]);
      deepStrictEqual(exit, 0, stdout + stderr);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  }, 15000);
}
