import { isBuiltin } from "node:module";
import { readdir, readFile } from "node:fs/promises";
import { dirname, join, relative, resolve } from "node:path";

const ts = new Bun.Transpiler({ loader: "ts" });
const tsx = new Bun.Transpiler({ loader: "tsx" });

async function imports(file: string) {
  const source = await readFile(file, "utf8");
  const parser = file.endsWith(".tsx") ? tsx : ts;
  return parser.scanImports(source).map(({ path }) => path);
}

function local(specifier: string, importer: string): string | undefined {
  if (!specifier.startsWith(".") && !specifier.startsWith("@spinjs/")) return;
  return Bun.resolveSync(specifier, dirname(importer));
}

export async function browserDependencies(root: string, entries: string[]): Promise<string[]> {
  const visited = new Set<string>();
  const queue = entries.map((entry) => resolve(root, entry));
  for (const file of queue) {
    if (visited.has(file)) continue;
    visited.add(file);
    if (file.endsWith(".json")) continue;
    for (const spec of await imports(file)) {
      if (
        isBuiltin(spec) ||
        /^(?:@spinjs\/(?:build|server|diagnostics|dev)(?:\/|$)|@spinjs\/spin\/compiler$)/.test(spec)
      ) {
        throw new Error(`${relative(root, file)} imports ${spec} into a browser`);
      }
      const target = local(spec, file);
      if (target) queue.push(target);
    }
  }
  return Array.from(visited, (file) => relative(root, file)).sort();
}

const roots = {
  compiler: "packages/spinnaret/src",
  diagnostics: "packages/diagnostics/src",
  project: "packages/server/src/project",
  plugin: "packages/dev/src/plugin",
  api: "packages/dev/src/api",
  mcp: "packages/dev/src/mcp",
  lsp: "packages/dev/src/lsp",
  skill: "packages/dev/src/skill",
  examples: "packages/dev/src/examples",
};

async function lint(root: string) {
  const areas = Object.entries(roots);
  for (const [area, path] of areas) {
    const dir = join(root, path);
    const files = (await readdir(dir, { recursive: true })).filter((file) =>
      /(?<!\.test)(?<!\.d)\.tsx?$/.test(file),
    );
    if (!files.length) throw new Error(`Missing sources: ${path}`);
    for (const name of files) {
      const file = join(dir, name);
      for (const spec of await imports(file)) {
        const resolved = local(spec, file);
        if (!resolved) continue;
        const target = relative(root, resolved);
        const [other, base] = areas.find(([, prefix]) => target.startsWith(`${prefix}/`)) ?? [];
        if (!other || area === other) continue;
        if (
          area === "compiler" ||
          (area === "diagnostics" && other === "api") ||
          (area === "project" && other === "plugin") ||
          (spec.startsWith(".") && target !== `${base}/index.ts`)
        ) {
          throw new Error(`${relative(root, file)} crosses the ${other} boundary with ${spec}`);
        }
      }
    }
  }
  await browserDependencies(root, [
    "packages/runtime/src/index.ts",
    "packages/runtime/src/machines.ts",
    "packages/runtime/src/runtime/index.ts",
    "internal/kit/src/web.tsx",
    "apps/studio/src/workbench/entry.tsx",
    "apps/studio/src/workbench/probe.ts",
  ]);
}

if (import.meta.main) await lint(resolve(import.meta.dir, "../.."));
