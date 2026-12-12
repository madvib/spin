/**
 * The project's component tree on disk: discovery, tags, and the dts writer.
 *
 * Project-owned: `spin init` writes the dts, the bundler stage refreshes
 * it, and the components procedures read it — all three through here, so
 * the walk, the prefix, and the tag derivation cannot disagree.
 */

import {
  renderComponentsDts as renderTagsDts,
  tagForProjectFile,
  type ComponentDtsBinding,
  type ComponentDtsEntry,
  type ComponentDtsSfcProps,
  type ComponentFramework,
} from "@spinjs/components/compiler";
import { extractScript, stripScript } from "@spinjs/components/runtime";
import { resolveProjectDir } from "./resolve-dir.ts";

export type { ComponentDtsBinding, ComponentDtsEntry, ComponentFramework };

/** The options that locate a project's components. */
export interface ProjectComponentsOptions {
  /** Project directory holding user-authored `.spin` components. Default `"spin/components"`. */
  readonly componentsDir?: string;
  /** Custom-element prefix for files under `componentsDir`. Defaults to the sanitized package name, else `"app"`. */
  readonly prefix?: string;
  /** Fallback prefix when no package name resolves. Default `"app"`. */
  readonly fallbackPrefix?: string;
  /** Non-native custom primitive tags supplied by the preset manifest. */
  readonly primitiveTags?: readonly string[];
}

export async function writeNewProjectComponent(root: string, file: string, content: string): Promise<void> {
  const { mkdir, writeFile } = await import("node:fs/promises");
  const { dirname, join } = await import("node:path");
  const target = join(root, file);
  await mkdir(dirname(target), { recursive: true });
  try {
    await writeFile(target, content, { encoding: "utf8", flag: "wx" });
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "EEXIST") {
      throw new Error(`Component already exists at ${file}; keep or move it before copying this example.`, { cause: error });
    }
    throw error;
  }
}

/** Every `.spin` component under a directory, relative to the project root. */
export async function projectComponentFiles(
  root: string,
  componentsDir: string,
): Promise<string[]> {
  const path = await import("node:path");
  const fs = await import("node:fs/promises");
  const resolved = await resolveProjectDir(root, componentsDir, "components");
  if (resolved.file) {
    return resolved.path.endsWith(".spin")
      ? [path.relative(root, resolved.path).split(path.sep).join("/")]
      : [];
  }
  const out: string[] = [];
  const walk = async (dir: string): Promise<void> => {
    let entries;
    try {
      entries = await fs.readdir(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) await walk(full);
      else if (entry.isFile() && entry.name.endsWith(".spin")) {
        out.push(path.relative(root, full).split(path.sep).join("/"));
      }
    }
  };
  await walk(resolved.path);
  return out.sort();
}

/** One resolved project component: the file, its dir, and the tag it registers. */
export interface ProjectComponentEntry {
  /** The file path relative to the project root (posix), or absolute when outside it. */
  readonly file: string;
  /** The components dir the file was found under, same form as `file`. */
  readonly dir: string;
  /** The file's path under its dir, without `.spin` (e.g. `select/basic`). */
  readonly name: string;
  /** The custom-element tag the build registers for this file. */
  readonly tag: string;
}

/**
 * The project's components dirs in build resolution order — the same dirs
 * `spinComponentsStage` scans: the integration's `componentsDirs` (upstream
 * design systems first, the project after, as `createDesignSystem` merges
 * them), else its `componentsDir`, else `spin/components`; then the
 * app-local `lib/components` convention. An explicit `componentsDir`
 * option is the whole set, matching the stage's override.
 */
export async function resolveProjectComponentDirs(
  root: string,
  options: ProjectComponentsOptions = {},
): Promise<string[]> {
  const path = await import("node:path");
  const fs = await import("node:fs");
  let declared: string[];
  if (options.componentsDir !== undefined) {
    declared = [options.componentsDir];
  } else {
    declared = [];
    try {
      const { loadSpinIntegration } = await import("./integration.ts");
      const { integration } = await loadSpinIntegration(root);
      declared.push(
        ...(integration.componentsDirs?.length
          ? integration.componentsDirs
          : integration.componentsDir !== undefined
            ? [integration.componentsDir]
            : ["spin/components"]),
      );
    } catch {
      declared.push("spin/components");
    }
    if (fs.existsSync(path.join(root, "lib", "components"))) {
      declared.push("lib/components");
    }
  }
  const out: string[] = [];
  for (const dir of declared) {
    const resolved = (await resolveProjectDir(root, dir, "components")).path;
    if (!out.includes(resolved)) out.push(resolved);
  }
  return out;
}

/**
 * Every `.spin` component the build would register for this project, in
 * resolution order: inherited upstream dirs included, app-local files
 * last. A file found under two dirs is listed once, under the first.
 * Duplicate tags across dirs are both listed — distinguished by file and
 * dir — because the build refuses that collision at compile time and the
 * inventory should show where it lives rather than pick silently.
 */
export async function resolveProjectComponents(
  root: string,
  options: ProjectComponentsOptions = {},
): Promise<ProjectComponentEntry[]> {
  const path = await import("node:path");
  const { loadSpinIntegration } = await import("./integration.ts");
  let prefix = options.prefix ?? options.fallbackPrefix;
  if (prefix === undefined) {
    try {
      prefix = (await loadSpinIntegration(root)).integration.prefix;
    } catch {}
  }
  prefix ??= await prefixForFile(path.join(root, "package.json"), options);
  const relPosix = (abs: string): string =>
    path.relative(root, abs).split(path.sep).join("/");
  const out: ProjectComponentEntry[] = [];
  const seen = new Set<string>();
  for (const dir of await resolveProjectComponentDirs(root, options)) {
    for (const file of await projectComponentFiles(root, dir)) {
      const abs = path.resolve(root, file);
      if (seen.has(abs)) continue;
      seen.add(abs);
      const absPosix = abs.replace(/\\/g, "/");
      const dirPosix = dir.replace(/\\/g, "/");
      out.push({
        file: relPosix(abs),
        dir: relPosix(dir),
        name: path.relative(dir, abs).split(path.sep).join("/").replace(/\.spin$/, ""),
        tag: tagForProjectFile(absPosix, dirPosix, prefix),
      });
    }
  }
  return out;
}

const sanitizePrefix = (raw: string): string => {
  let base = raw;
  const slash = base.lastIndexOf("/");
  if (slash >= 0) base = base.slice(slash + 1);
  const out = base
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return out === "" || out === "workspace" ? "app" : out;
};

/** The prefix a file's nearest named manifest declares, or `"app"`. */
export async function prefixForFile(
  file: string,
  options: ProjectComponentsOptions = {},
): Promise<string> {
  if (options.prefix !== undefined) return options.prefix;
  if (options.fallbackPrefix !== undefined) return options.fallbackPrefix;
  try {
    const path = await import("node:path");
    const fs = await import("node:fs/promises");
    let dir = path.dirname(file);
    for (let depth = 0; depth < 6; depth++) {
      try {
        const raw = await fs.readFile(path.join(dir, "package.json"), "utf8");
        const manifest: unknown = JSON.parse(raw);
        const name =
          typeof manifest === "object" && manifest !== null && "name" in manifest
            ? (manifest as { name?: unknown }).name
            : undefined;
        if (typeof name === "string" && name.length > 0) {
          return sanitizePrefix(name);
        }
      } catch {}
      const parent = path.dirname(dir);
      if (parent === dir) break;
      dir = parent;
    }
  } catch {}
  return "app";
}

/** The project's component tags and Spin primitive tags as JSX types. */
export function renderComponentsDts(
  tags: readonly ComponentDtsEntry[],
  frameworks?: readonly ComponentFramework[],
  primitiveTags: readonly string[] = [],
): string {
  return frameworks === undefined
    ? renderTagsDts([...primitiveTags, ...tags])
    : renderTagsDts([...primitiveTags, ...tags], frameworks);
}

/**
 * The frameworks a project's manifest spends.
 *
 * A dependency in any of the three tables counts: the project reads the
 * framework there, so its components are typed there. A manifest that
 * cannot be read — or names no framework — falls back to React and
 * Solid, the two JSX dialects the tags read the same in.
 */
async function projectFrameworks(projectRoot: string): Promise<readonly ComponentFramework[]> {
  try {
    const fs = await import("node:fs/promises");
    const path = await import("node:path");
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

export async function writeComponentDeclarations(
  out: string, body: string, projectRoot: string,
): Promise<void> {
  const fs = await import("node:fs/promises");
  const path = await import("node:path");
  const dir = path.dirname(out);
  const primitiveExports = await projectPrimitiveExports(projectRoot);
  const declarations = [
    [out, `/// <reference path="./spin-virtual-modules.d.ts" />\n${body}`],
    [
      path.join(dir, "spin-virtual-modules.d.ts"),
      [
        "// Generated by spin. Do not edit.",
        'declare module "spin/styles.css";',
        'declare module "spin.css";',
        'declare module "uno.css";',
        'declare module "spin/components";',
        'declare module "spin/primitives" {',
        '  export const alert: (args?: Record<string, unknown>) => string & Record<string, string>;',
        '  export const badge: (args?: Record<string, unknown>) => string & Record<string, string>;',
        '  export const breadcrumbs: (args?: Record<string, unknown>) => string & Record<string, string>;',
        '  export const button: (args?: Record<string, unknown>) => string & Record<string, string>;',
        '  export const card: (args?: Record<string, unknown>) => string & Record<string, string>;',
        '  export const checkbox: (args?: Record<string, unknown>) => string & Record<string, string>;',
        '  export const details: (args?: Record<string, unknown>) => string & Record<string, string>;',
        '  export const dialog: (args?: Record<string, unknown>) => string & Record<string, string>;',
        '  export const field: (args?: Record<string, unknown>) => string & Record<string, string>;',
        '  export const fieldset: (args?: Record<string, unknown>) => string & Record<string, string>;',
        '  export const hide: (args?: Record<string, unknown>) => string & Record<string, string>;',
        '  export const hr: (args?: Record<string, unknown>) => string & Record<string, string>;',
        '  export const join: (args?: Record<string, unknown>) => string & Record<string, string>;',
        '  export const kbd: (args?: Record<string, unknown>) => string & Record<string, string>;',
        '  export const label: (args?: Record<string, unknown>) => string & Record<string, string>;',
        '  export const meter: (args?: Record<string, unknown>) => string & Record<string, string>;',
        '  export const panel: (args?: Record<string, unknown>) => string & Record<string, string>;',
        '  export const progress: (args?: Record<string, unknown>) => string & Record<string, string>;',
        '  export const prose: (args?: Record<string, unknown>) => string & Record<string, string>;',
        '  export const radio: (args?: Record<string, unknown>) => string & Record<string, string>;',
        '  export const range: (args?: Record<string, unknown>) => string & Record<string, string>;',
        '  export const skeleton: (args?: Record<string, unknown>) => string & Record<string, string>;',
        '  export const stat: (args?: Record<string, unknown>) => string & Record<string, string>;',
        '  export const swatch: (args?: Record<string, unknown>) => string & Record<string, string>;',
        '  export const switchInput: (args?: Record<string, unknown>) => string & Record<string, string>;',
        '  export const table: (args?: Record<string, unknown>) => string & Record<string, string>;',
        '  export const tooltip: (args?: Record<string, unknown>) => string & Record<string, string>;',
        '}',
        'declare module "spin/tokens" {',
        '  export interface TokenRef { readonly token: string }',
        '  export interface Tokens { readonly [path: string]: any }',
        '  export const tokens: Tokens;',
        '}',
        'declare module "*.spin";',
        "",
      ].join("\n"),
    ],
  ] as const;
  await fs.mkdir(dir, { recursive: true });
  for (const [file, content] of declarations) {
    let previous: string | undefined;
    try {
      previous = await fs.readFile(file, "utf8");
    } catch (error) {
      if (!(error instanceof Error && "code" in error && error.code === "ENOENT")) throw error;
    }
    if (previous !== content) await fs.writeFile(file, content);
  }
}

/** Write or refresh `src/spin-components.d.ts` (or `spin/components/components.d.ts` during build). */
export async function writeProjectComponentsDts(
  projectRoot: string,
  options: ProjectComponentsOptions = {},
  mode: { readonly onlyIfSrcExists?: boolean } = {},
): Promise<void> {
  const fs = await import("node:fs/promises");
  const path = await import("node:path");
  const componentsDir = options.componentsDir ?? "spin/components";
  let srcIsDir = false;
  try {
    srcIsDir = (await fs.stat(path.join(projectRoot, "src"))).isDirectory();
  } catch {
    srcIsDir = false;
  }
  if (mode.onlyIfSrcExists && !srcIsDir) return;
  const files = await projectComponentFiles(projectRoot, componentsDir);
  const probe = files.length > 0 ? `${projectRoot}/${files[0]}` : `${projectRoot}/package.json`;
  const prefix = await prefixForFile(probe, options);
  const resolved = (await resolveProjectDir(projectRoot, componentsDir, "components")).path;
  const outEarly = srcIsDir
    ? path.join(projectRoot, "src", "spin-components.d.ts")
    : path.join(resolved, "components.d.ts");
  if (!srcIsDir) {
    try {
      if (!(await fs.stat(resolved)).isDirectory()) return;
    } catch {
      return;
    }
  }
  const outDir = path.dirname(outEarly);
  const entries = await collectComponentDtsEntries(
    projectRoot,
    files.map((file) => ({
      file,
      tag: tagForProjectFile(`${projectRoot}/${file}`, resolved, prefix),
    })),
    outDir,
  );
  const body = renderComponentsDts(
    entries,
    await projectFrameworks(projectRoot),
    options.primitiveTags ?? [],
  );
  await writeComponentDeclarations(outEarly, body, projectRoot);
}

/** One component file and the tag it registers, for declaration collection. */
export interface ComponentDtsSourceFile {
  readonly file: string;
  readonly tag: string;
}

/** Parse each SFC's script bindings into typed declaration entries. */
export async function collectComponentDtsEntries(
  projectRoot: string,
  sources: readonly ComponentDtsSourceFile[],
  outDir: string,
): Promise<ComponentDtsEntry[]> {
  const fs = await import("node:fs/promises");
  const path = await import("node:path");
  return Promise.all(
    sources.map(async ({ file, tag }) => {
      try {
        const html = await fs.readFile(path.join(projectRoot, file), "utf8");
        const body = extractScript(html);
        if (body === undefined) return { tag, bindings: [] as ComponentDtsBinding[] };
        const script = stripScript(body);
        const byLocal = new Map<string, ComponentDtsBinding>();
        for (const match of script.module.matchAll(
          /import\s+(?:type\s+)?\{([^}]*)\}\s*from\s*["']([^"']+)["']/g,
        )) {
          const specifier = match[2] ?? "";
          const named = (match[1] ?? "")
            .split(",")
            .map((part) => part.trim())
            .filter((part) => part.length > 0);
          for (const part of named) {
            const pieces = part.split(/\s+as\s+/).map((piece) => piece.trim());
            const importedName = pieces[0] ?? "";
            const local = pieces[1] ?? importedName;
            if (importedName === "" || local === "") continue;
            let importSource = specifier;
            if (importSource.startsWith(".")) {
              const htmlDir = path.dirname(path.join(projectRoot, file));
              const absolute = path.resolve(htmlDir, importSource);
              const relative = path.relative(outDir, absolute).split(path.sep).join("/");
              importSource = relative.startsWith(".") ? relative : `./${relative}`;
            }
            byLocal.set(local, { importSource, importedName });
          }
        }
        const bindings: ComponentDtsBinding[] = [];
        for (const call of script.calls) {
          const found = byLocal.get(call.factory);
          if (found === undefined) continue;
          const binding: ComponentDtsBinding = call.exported === true
            ? { ...found, controllerName: call.name }
            : found;
          if (
            !bindings.some(
              (seen) =>
                seen.importSource === binding.importSource &&
                seen.importedName === binding.importedName &&
                seen.controllerName === binding.controllerName,
            )
          ) {
            bindings.push(binding);
          }
        }
        const sfcProps = script.propsDecl === undefined ? undefined : collectSfcProps(script, byLocal);
        return sfcProps === undefined ? { tag, bindings } : { tag, bindings, sfcProps };
      } catch {
        return { tag, bindings: [] as ComponentDtsBinding[] };
      }
    }),
  );
}

function typeDeclBlock(moduleText: string, name: string): string | undefined {
  const match = new RegExp(`(?:^|\\n)(?:export\\s+)?(?:interface|type)\\s+${name}(?![\\w$])`).exec(moduleText);
  if (match === null) return undefined;
  const start = match.index + (moduleText[match.index] === "\n" ? 1 : 0);
  let depth = 0;
  let seenBrace = false;
  for (let i = start; i < moduleText.length; i++) {
    const ch = moduleText[i]!;
    if (ch === "{") { depth++; seenBrace = true; }
    else if (ch === "}") { depth--; if (seenBrace && depth === 0) return moduleText.slice(start, i + 1).trim(); }
    else if (ch === ";" && !seenBrace) return moduleText.slice(start, i + 1).trim();
  }
  return undefined;
}

function collectSfcProps(
  script: ReturnType<typeof stripScript>,
  byLocal: ReadonlyMap<string, ComponentDtsBinding>,
): ComponentDtsSfcProps {
  const decl = script.propsDecl!;
  const referenced = new Set<string>();
  const scan = (text: string): void => {
    for (const id of text.match(/[A-Za-z_$][\w$]*/g) ?? []) referenced.add(id);
  };
  for (const field of decl.fields) if (field.type !== undefined) scan(field.type);
  const declarations: string[] = [];
  const queued = new Set<string>(referenced);
  for (const name of queued) {
    const block = typeDeclBlock(script.module, name);
    if (block !== undefined) {
      declarations.push(block);
      scan(block);
    }
  }
  for (const name of referenced) {
    if (declarations.some((block) => block.includes(`interface ${name}`) || block.includes(`type ${name}`))) continue;
    const block = typeDeclBlock(script.module, name);
    if (block !== undefined) declarations.push(block);
  }
  const imports = [...byLocal.entries()]
    .filter(([local]) => referenced.has(local))
    .map(([local, binding]) => ({
      name: local,
      importedName: binding.importedName,
      importSource: binding.importSource,
    }))
    .filter((entry, index, all) => all.findIndex((other) => other.name === entry.name) === index);
  return {
    fields: decl.fields.map((f) => (f.type === undefined ? { name: f.name } : { name: f.name, type: f.type })),
    imports,
    declarations,
  };
}
