/**
 * The `.spin → define()` stage shell: bundler hooks only.
 *
 * The pure transform (parse, emit, module rendering) lives in
 * `@spinjs/spin/compiler`; the project tree (walk, prefix, dts)
 * lives in `../project/components.ts`. This module owns neither — only
 * the unplugin hooks that wire them into the bundler.
 */

import type { UnpluginOptions } from "unplugin";
import { dirname, relative } from "node:path";
import {
  renderComponentsModule,
  resolveIncludes,
  SPIN_COMPONENTS_ID,
  tagForComponentSource,
  tagForProjectFile,
  transformMarkup,
  type ComponentFramework,
  type ActionImports,
} from "@spinjs/spin/compiler";
import { primitiveCustomTags } from "@spinjs/primitives/contracts";
import {
  COMPONENTS_DIR,
  designSystemPrefixes,
  collectComponentDtsEntries,
  loadSpinIntegration,
  prefixForFile,
  projectComponentFiles,
  renderComponentsDts,
  resolveProjectComponentDirs,
  resolveProjectDir,
  writeComponentDeclarations,
  writeProjectComponentsDts,
  type LoadedSpinIntegration,
  type SpinIntegration,
} from "@spinjs/server/project";

/**
 * The `.spin → define()` stage: compiles a component example into a
 * custom element. Consume names resolve beside the markup first (the
 * machine's own example) and fall back to `@spinjs/spin`, so a
 * markup that lives outside the package needs no path option.
 */
export interface SpinComponentsOptions {
  /** Project directory holding user-authored `.spin` components. Default `"spin/components"`. */
  readonly componentsDir?: string;
  /** Custom-element prefix for files under `componentsDir`. Defaults to the sanitized package name, else `"app"`. */
  readonly prefix?: string;
  /** Fallback prefix when no package name resolves. Default `"app"`. */
  readonly fallbackPrefix?: string;
  /** Physical paths keep webpack-like resolvers from virtualizing component ids. */
  readonly physicalComponents?: boolean;
  /**
   * Import prefix of the generated DS modules. The `<prefix>/components`
   * spelling resolves to the project components registration module;
   * absent, the integration's per-brand `<brand>-ui` namespaces.
   */
  readonly specifierPrefix?: string;
  readonly stylesheetStage?: boolean;
  /** @internal Only supplied by the development workbench. */
  readonly inspectionModule?: string;
}

export { SPIN_COMPONENTS_ID, tagForProjectFile };
export { projectComponentFiles, writeProjectComponentsDts };

async function projectFrameworks(projectRoot: string): Promise<readonly ComponentFramework[]> {
  const fs = await import("node:fs/promises");
  const path = await import("node:path");
  try {
    const manifest = JSON.parse(
      await fs.readFile(path.join(projectRoot, "package.json"), "utf8"),
    ) as {
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
      peerDependencies?: Record<string, string>;
    };
    const deps = {
      ...manifest.dependencies,
      ...manifest.devDependencies,
      ...manifest.peerDependencies,
    };
    const found: ComponentFramework[] = [];
    if ("react" in deps) found.push("react");
    if ("solid-js" in deps) found.push("@solidjs/web" in deps ? "solid2" : "solid");
    if ("svelte" in deps) found.push("svelte");
    if ("vue" in deps) found.push("vue");
    return found.length > 0 ? found : ["react", "solid"];
  } catch {
    return ["react", "solid"];
  }
}

export function spinComponentsStage(options: SpinComponentsOptions = {}): UnpluginOptions {
  const actionsDir = "actions";
  const componentsDir = options.componentsDir ?? COMPONENTS_DIR;
  let projectRoot = process.cwd();
  let inspectionModule = options.inspectionModule;
  const cachedPrefixes = new Map<string, string>();
  let loadedIntegration: LoadedSpinIntegration | undefined;
  let integration: SpinIntegration | undefined;
  const integrationOf = async (): Promise<SpinIntegration | undefined> => {
    if (options.prefix !== undefined && options.componentsDir !== undefined) return undefined;
    const loaded = await loadSpinIntegration(projectRoot);
    if (loaded !== loadedIntegration) {
      loadedIntegration = loaded;
      integration = loaded.integration;
      cachedPrefixes.clear();
    }
    return integration;
  };
  // Dirs come from the server project's shared resolution — the same
  // integration dirs, `lib/components` convention, and order the RPC
  // inventory reads — so the build and the listing cannot drift. Warm
  // the stage's cached integration first so a prefix change still
  // invalidates the cached prefix below.
  const componentDirsOf = async (): Promise<string[]> => {
    await integrationOf();
    const dirs = await resolveProjectComponentDirs(
      projectRoot,
      options.componentsDir !== undefined ? { componentsDir: options.componentsDir } : {},
    );
    return dirs.map((dir) => relative(projectRoot, dir).split("\\").join("/"));
  };
  const prefixOf = async (file: string): Promise<string> => {
    const cfg = await integrationOf();
    const prefix = options.prefix ?? cfg?.prefix;
    if (prefix !== undefined) return prefix;
    const key = dirname(file);
    const cached = cachedPrefixes.get(key);
    if (cached !== undefined) return cached;
    const resolved = await prefixForFile(file, options);
    cachedPrefixes.set(key, resolved);
    return resolved;
  };
  const resolvedDirFor = async (file?: string): Promise<string> => {
    const clean = file?.split("?")[0]?.replace(/\\/g, "/");
    const dirs = await componentDirsOf();
    for (const dir of dirs) {
      const resolved = (await resolveProjectDir(projectRoot, dir, "components")).path.replace(
        /\\/g,
        "/",
      );
      if (clean !== undefined && (clean === resolved || clean.startsWith(`${resolved}/`)))
        return resolved;
    }
    return (await resolveProjectDir(projectRoot, dirs[0] ?? componentsDir, "components")).path;
  };
  const underDirOf = async (file: string): Promise<boolean> => {
    const clean = file.split("?")[0]!.replace(/\\/g, "/");
    for (const dir of await componentDirsOf()) {
      const resolved = (await resolveProjectDir(projectRoot, dir, "components")).path.replace(
        /\\/g,
        "/",
      );
      if (clean === resolved || clean.startsWith(`${resolved}/`)) return true;
    }
    return false;
  };
  const componentFilesOf = async (): Promise<Array<{ file: string; dir: string }>> => {
    const path = await import("node:path");
    const prefix = await prefixOf(`${projectRoot}/package.json`);
    const out: Array<{ file: string; dir: string }> = [];
    const owners = new Map<string, string>();
    const seen = new Set<string>();
    for (const dir of await componentDirsOf()) {
      const resolved = (await resolveProjectDir(projectRoot, dir, "components")).path;
      for (const file of await projectComponentFiles(projectRoot, dir)) {
        const abs = path.resolve(projectRoot, file);
        if (seen.has(abs)) continue;
        seen.add(abs);
        const tag = tagForProjectFile(
          abs.replace(/\\/g, "/"),
          resolved.replace(/\\/g, "/"),
          prefix,
        );
        const owner = owners.get(tag);
        if (owner !== undefined && owner !== dir) {
          throw new Error(
            `[spin] custom-element tag "${tag}" is claimed by both ${owner} and ${dir}`,
          );
        }
        owners.set(tag, dir);
        out.push({ file, dir: resolved });
      }
    }
    return out;
  };
  const writeDts = async (): Promise<void> => {
    const dirs = await componentDirsOf();
    const prefix = await prefixOf(`${projectRoot}/package.json`);
    if (dirs.length <= 1) {
      await writeProjectComponentsDts(projectRoot, {
        ...options,
        componentsDir: dirs[0] ?? componentsDir,
        prefix,
        primitiveTags: primitiveCustomTags(),
      });
      return;
    }
    const fs = await import("node:fs/promises");
    const path = await import("node:path");
    let srcIsDir = false;
    try {
      srcIsDir = (await fs.stat(path.join(projectRoot, "src"))).isDirectory();
    } catch {}
    const out = srcIsDir
      ? path.join(projectRoot, "src", "spin-components.d.ts")
      : path.join(
          (await resolveProjectDir(projectRoot, dirs[0]!, "components")).path,
          "components.d.ts",
        );
    const files = await componentFilesOf();
    const entries = await collectComponentDtsEntries(
      projectRoot,
      files.map(({ file, dir }) => ({
        file: path.relative(projectRoot, path.resolve(projectRoot, file)),
        tag: tagForProjectFile(path.resolve(projectRoot, file), dir, prefix),
      })),
      path.dirname(out),
    );
    const body = renderComponentsDts(
      entries,
      await projectFrameworks(projectRoot),
      primitiveCustomTags(),
    );
    await writeComponentDeclarations(out, body, projectRoot, options);
  };
  return {
    name: "spin-components",
    enforce: "pre",
    vite: {
      configResolved(config: { root: string; command: string }): void {
        projectRoot = config.root;
        if (config.command !== "serve") inspectionModule = undefined;
      },
    },
    async buildStart() {
      await writeDts();
    },
    async resolveId(id, importer) {
      if (id === SPIN_COMPONENTS_ID || id === `\0${SPIN_COMPONENTS_ID}`) {
        return SPIN_COMPONENTS_ID;
      }
      if (options.specifierPrefix !== undefined && id === `${options.specifierPrefix}/components`) {
        return SPIN_COMPONENTS_ID;
      }
      if (options.specifierPrefix === undefined && id.endsWith("/components")) {
        const integration = await integrationOf();
        if (
          integration !== undefined &&
          designSystemPrefixes(integration).some((prefix) => id === `${prefix}/components`)
        ) {
          return SPIN_COMPONENTS_ID;
        }
      }
      if (id.startsWith("@spinjs/spin/") && id.endsWith(".spin")) {
        if (import.meta.url.startsWith("file:")) {
          const path = await import("node:path");
          const { createRequire } = await import("node:module");
          const machines = path.dirname(
            createRequire(import.meta.url).resolve("@spinjs/spin"),
          );
          const file = path.join(machines, id.slice("@spinjs/spin/".length));
          return options.physicalComponents ? file : `${file}?spin-component`;
        }
        const resolveHook =
          typeof this === "object" && this !== null ? Reflect.get(this, "resolve") : undefined;
        if (typeof resolveHook === "function") {
          const resolved: unknown = await resolveHook.call(this, id, importer, { skipSelf: true });
          const resolvedId =
            typeof resolved === "object" && resolved !== null
              ? Reflect.get(resolved, "id")
              : undefined;
          if (typeof resolvedId === "string") {
            const file = resolvedId.split("?")[0];
            return options.physicalComponents ? file : `${file}?spin-component`;
          }
        }
        return undefined;
      }
      if (
        id.endsWith(".spin") &&
        (await componentDirsOf()).some(
          (dir) => id.startsWith(`${dir}/`) || id.startsWith(`/${dir}/`),
        )
      ) {
        const path = await import("node:path");
        const rel = id.startsWith("/") ? id.slice(1) : id;
        const file = path.resolve(projectRoot, rel);
        return options.physicalComponents ? file : `${file}?spin-component`;
      }
      if (id.includes("?raw") || id.includes("?url")) return undefined;
      if (id.endsWith(".spin") && importer && !importer.includes("node_modules")) {
        const path = await import("node:path");
        if (options.physicalComponents && path.isAbsolute(id)) return undefined;
        const real = path.resolve(path.dirname(importer.split("?")[0]!), id);
        return options.physicalComponents ? real : `${real}?spin-component`;
      }
      return undefined;
    },
    loadInclude(id) {
      return (
        id.endsWith("?spin-component") ||
        id === SPIN_COMPONENTS_ID ||
        id === `\0${SPIN_COMPONENTS_ID}` ||
        (options.specifierPrefix !== undefined &&
          id === `${options.specifierPrefix}/components`)
      );
    },
    async load(id) {
      if (id === SPIN_COMPONENTS_ID || id === `\0${SPIN_COMPONENTS_ID}`) {
        const files = (await componentFilesOf()).map(({ file }) => file);
        return renderComponentsModule(files);
      }
      const real = id.split("?")[0]!;
      const path = await import("node:path");
      const fs = await import("node:fs/promises");
      const file = path.isAbsolute(real) ? real : path.resolve(projectRoot, real);
      return fs.readFile(file, "utf8");
    },
    transformInclude(id) {
      return (
        id.endsWith("?spin-component") ||
        (options.physicalComponents === true && id.endsWith(".spin"))
      );
    },
    async transform(source, id) {
      const file = id.split("?")[0]!;
      const projectFile = await underDirOf(file);
      if (projectFile) await writeDts();
      const fs = await import("node:fs/promises");
      const path = await import("node:path");
      const readFile = (file: string): Promise<string> => fs.readFile(file, "utf8");
      const code = await resolveIncludes(source, id, readFile);
      const tag = tagForComponentSource(file, await resolvedDirFor(file), await prefixOf(file));
      const dir = file.split("/").slice(0, -1).join("/");
      const findActions = async (start: string): Promise<string | undefined> => {
        let current = start;
        for (let depth = 0; depth < 4; depth++) {
          try {
            const entries = await fs.readdir(path.join(current, actionsDir));
            void entries;
            return path.join(current, actionsDir);
          } catch {}
          const parent = path.dirname(current);
          if (parent === current) return undefined;
          current = parent;
        }
        return undefined;
      };
      const actionsPath = await findActions(dir);
      let actionImports = "";
      const actionNames: string[] = [];
      const toKebab = (name: string): string =>
        name.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
      try {
        if (!actionsPath) throw new Error("no actions");
        const files = await fs.readdir(actionsPath);
        for (const f of files) {
          if (!f.endsWith(".action.ts")) continue;
          const mod = `./${path.relative(dir, actionsPath)}/${f}`;
          const src = await fs.readFile(path.join(actionsPath, f), "utf8");
          const names = [...src.matchAll(/export const (\w+)/g)].map((m) => m[1]!);
          for (const name of names) {
            const alias = `${name}_${actionNames.length}`;
            actionImports += `import { ${name} as ${alias} } from ${JSON.stringify(mod)};\n`;
            actionNames.push(`${JSON.stringify(name)}: ${alias}`);
            const kebab = toKebab(name);
            if (kebab !== name) actionNames.push(`${JSON.stringify(kebab)}: ${alias}`);
          }
        }
      } catch {
        // No actions directory: markup wires no actions.
      }
      const actions: ActionImports = { imports: actionImports, entries: actionNames };
      const inspection = inspectionModule && projectFile
        ? { module: inspectionModule, source: path.relative(projectRoot, file).replaceAll("\\", "/") }
        : undefined;
      return { code: transformMarkup(code, { id, tag, actions, inspection }), map: null };
    },
  };
}

export default spinComponentsStage;
