/**
 * Build the prebuilt framework matrix.
 *
 * Each framework gets one ESM module exporting `mount(root, subject)`. The
 * docs preview shell imports that module once and calls `mount` when the
 * selection changes; no compiler, workspace, or embed runs in a preview.
 *
 * Memory is the design constraint. Every step runs in its own process under an
 * address-space cap, and no step imports a module it does not use.
 *
 * `public/examples/examples.css` is FROZEN: the subjects still wear string
 * classes, and no generator compiles strings anymore. If the subjects
 * change, convert them to typed calls and rebuild their stylesheet from
 * the recipe pipeline — or regenerate this file's CSS by hand.
 *
 * Usage: `bun run tooling/build-examples.ts [--only=<step>]`.
 */
import { spawnSync } from "node:child_process";
import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";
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
    find: /^minimal-ui\/tokens$/,
    replacement: resolve(repo, "packages/theme/src/tokens.ts"),
  },
  {
    find: /^minimal-ui\/primitives$/,
    replacement: resolve(repo, "packages/runtime/src/primitives.ts"),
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
      return [vue({ template: { compilerOptions: { isCustomElement: (tag: string) => tag === "badge" } } })];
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

const steps: Record<string, () => Promise<void>> = {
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
