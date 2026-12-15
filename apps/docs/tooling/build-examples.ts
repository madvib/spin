/**
 * Build the prebuilt framework matrix.
 *
 * Each framework gets one ESM module exporting `mount(root)`. The
 * docs preview shell imports that module once and calls `mount` when the
 * selection changes; no compiler, workspace, or embed runs in a preview.
 *
 * Memory is the design constraint. Every step runs in its own process under an
 * address-space cap, and no step imports a module it does not use.
 *
 * `public/examples/examples.css` is generated from the subjects' typed
 * calls by the recipe pipeline (the `css` step) — never edited by hand.
 *
 * Usage: `bun run tooling/build-examples.ts [--only=<step>]`.
 */
import { spawnSync } from "node:child_process";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { build } from "vite";

const docs = resolve(import.meta.dirname, "..");
const repo = resolve(docs, "../..");
const out = resolve(docs, "public/examples");

const runtimeAlias = {
  find: /^@spinjs\/runtime\/runtime$/,
  replacement: resolve(repo, "packages/runtime/src/runtime/index.ts"),
};

// The subjects import the docs brand's generated modules; standalone lib
// builds have no spin plugin to alias them, so they resolve to the runtime
// entries directly (token refs are var names, identical across brands).
const brandAliases = [
  runtimeAlias,
  {
    find: /^playground-ui\/tokens$/,
    replacement: resolve(repo, "packages/theme/src/tokens.ts"),
  },
  {
    find: /^playground-ui\/primitives$/,
    replacement: resolve(docs, "examples/primitives-barrel.ts"),
  },
  {
    find: /^playground-ui\/icons$/,
    replacement: resolve(repo, "packages/spinnaret/src/values.ts"),
  },
  {
    find: /^playground-ui\/components$/,
    replacement: resolve(out, "components.gen.js"),
  },
];

const shared = {
  configFile: false,
  root: docs,
  publicDir: false,
  logLevel: "warn" as const,
  resolve: { alias: brandAliases },
  define: { "process.env.NODE_ENV": '"production"' },
  build: {
    minify: false,
    cssCodeSplit: false,
    reportCompressedSize: false,
    sourcemap: false,
    rollupOptions: {
      output: {
        chunkFileNames: "chunks/[name]-[hash].js",
        assetFileNames: "chunks/[name]-[hash][extname]",
      },
    },
  },
};

const frameworks = {
  vanilla: "examples/vanilla/main.ts",
  solid: "examples/solid/main.tsx",
  react: "examples/react/main.tsx",
  vue: "examples/vue/main.ts",
  svelte: "examples/svelte/main.ts",
} as const satisfies Record<string, string>;

type Framework = keyof typeof frameworks;

/** Each framework's compiler, imported only in that framework's process. */
async function frameworkPlugins(name: Framework): Promise<unknown[]> {
  switch (name) {
    case "vanilla":
      return [];
    case "solid": {
      const { default: solid } = await import("vite-plugin-solid");
      return [solid()];
    }
    case "react": {
      const { default: react } = await import("@vitejs/plugin-react");
      return [react()];
    }
    case "vue": {
      const { default: vue } = await import("@vitejs/plugin-vue");
      // Same-name primitive imports shadow custom-element tags in Vue
      // template resolution (see playground wiring).
      return [vue({ template: { compilerOptions: { isCustomElement: (tag: string) => tag === "badge" || tag.startsWith("spin-") || tag.startsWith("playground-") } } })];
    }
    case "svelte": {
      const { svelte } = await import("@sveltejs/vite-plugin-svelte");
      return [svelte()];
    }
  }
}

async function buildFramework(name: Framework): Promise<void> {
  // Only the framework compiler runs here. The components stage is
  // deliberately absent: wired standalone into a lib build it never settles
  // (a 150s hang with no output), and the matrix does not need it — machine
  // elements are the docs page's subject, not the prebuilt preview's.
  const result = await build({
    ...shared,
    plugins: (await frameworkPlugins(name)) as never,
    build: {
      ...shared.build,
      lib: {
        entry: resolve(docs, frameworks[name]),
        formats: ["es"],
        fileName: () => "index.js",
      },
      outDir: resolve(out, name),
      emptyOutDir: true,
    },
  });
  const chunks = (
    Array.isArray(result) ? result.flatMap((r) => r.output) : result.output
  ).filter((chunk) => chunk.type === "chunk");
  if (chunks.length === 0) {
    throw new Error(`framework build emitted no chunk: ${name}`);
  }
}

/** Compile every subject's typed calls into the preview stylesheet. */
async function generateExamplesCss(): Promise<void> {
  const { installNativeOxcParser } = await import("@spinjs/spinnaret/node-parser");
  installNativeOxcParser();
  const { createProjectCache } = await import("@spinjs/spinnaret");
  const { compileRecipesSheet } = await import("../../../packages/dev/src/plugin/recipes-sheet.ts");
  const { designLanguages, MINIMAL_ICONS, PH_ICONS, TABLER_ICONS } = await import("@spinjs/theme");
  const { parseTokens } = await import("@spinjs/theme");
  const { resolveBrandIcons, parseLibraryMapping } = await import(
    "../../../packages/dev/src/plugin/brand-icons.ts"
  );
  const parsedMinimal = parseTokens(designLanguages.minimal);
  const iconGroup = parsedMinimal.ok
    ? (parsedMinimal.tree as readonly unknown[]).find(
        (node): node is { name: string; children?: readonly unknown[] } =>
          typeof node === "object" &&
          node !== null &&
          (node as { name?: unknown }).name === "icon",
      )
    : undefined;
  const sizes = ((iconGroup?.children ?? []) as readonly { name?: unknown }[])
    .map((child) => child.name)
    .filter((name): name is string => typeof name === "string");
  const mappings: Record<string, ReturnType<typeof parseLibraryMapping>> = {};
  for (const doc of [TABLER_ICONS, PH_ICONS]) {
    const mapping = parseLibraryMapping(doc);
    mappings[mapping.set] = mapping;
  }
  const brandIcons = await resolveBrandIcons({
    themesDir: resolve(docs, "spin"),
    brands: ["default"],
    starter: MINIMAL_ICONS,
    mappings,
    sizes,
    specifierPrefixes: ["minimal-ui"],
  });
  const subjectFiles = [
    "solid/subjects/Styles.tsx",
    "solid/subjects/Primitives.tsx",
    "solid/subjects/Component.tsx",
    "react/subjects/Styles.tsx",
    "react/subjects/Primitives.tsx",
    "react/subjects/Component.tsx",
    "vanilla/subjects/styles.ts",
    "vanilla/subjects/primitives.ts",
    "vanilla/subjects/component.ts",
    "vue/subjects/Styles.vue",
    "vue/subjects/Primitives.vue",
    "vue/subjects/Component.vue",
    "svelte/subjects/Styles.svelte",
    "svelte/subjects/Primitives.svelte",
    "svelte/subjects/Component.svelte",
  ];
  const files: Record<string, string> = {};
  for (const rel of subjectFiles) {
    files[rel] = await readFile(resolve(docs, "examples", rel), "utf8");
  }
  const sheet = compileRecipesSheet({
    files,
    themes: designLanguages,
    emitReset: true,
    specifierPrefix: ["minimal-ui"],
    cache: createProjectCache(),
    icons: brandIcons.resolver,
  });
  await mkdir(out, { recursive: true });
  await writeFile(join(out, "examples.css"), sheet.css, "utf8");
  const { transformMarkup, tagForComponentSource } = await import(
    "../../../packages/runtime/src/compiler/transform.ts"
  );
  await mkdir(join(out, "components"), { recursive: true });
  const barrel: string[] = [];
  for (const name of ["capacity-meter", "dialog", "select"]) {
    const spinKey = `spin/components/${name}.spin`;
    const spinSource = await readFile(resolve(docs, `examples/shared/${name}.spin`), "utf8");
    const componentCode = transformMarkup(spinSource, {
      id: spinKey,
      tag: tagForComponentSource(spinKey, "spin/components", "playground"),
      actions: { imports: "", entries: [] },
    });
    await writeFile(join(out, "components", `${name}.gen.js`), componentCode, "utf8");
    barrel.push(`import "./components/${name}.gen.js";`);
  }
  await writeFile(join(out, "components.gen.js"), `${barrel.join("\n")}\n`, "utf8");
}

const steps: Record<string, () => Promise<void>> = {
  css: generateExamplesCss,
  ...Object.fromEntries(
    (Object.keys(frameworks) as Framework[]).map((name) => [
      name,
      () => buildFramework(name),
    ]),
  ),
};

/**
 * Run one step in its own process.
 *
 * The bound is structural, not a limit: one framework compiler per process,
 * no gallery compile, and a stylesheet generated from an explicit candidate
 * list. An address-space cap (`ulimit -v`) is not an option here — JSC
 * reserves address space it never touches, and a cap kills Bun outright.
 */
function runStep(name: string): void {
  const child = spawnSync(
    process.execPath,
    ["run", "tooling/build-examples.ts", `--only=${name}`],
    { cwd: docs, stdio: "inherit" },
  );
  if (child.status !== 0) {
    throw new Error(`examples step failed: ${name}`);
  }
}

const only = process.argv.find((arg) => arg.startsWith("--only="))?.slice(7);
if (only !== undefined && !(only in steps)) {
  throw new Error(`unknown examples step: ${only}`);
}

await mkdir(out, { recursive: true });
if (only !== undefined) {
  await steps[only]!();
} else {
  for (const name of Object.keys(steps)) {
    runStep(name);
  }
}
