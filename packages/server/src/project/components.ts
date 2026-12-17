/** The project's component tree on disk: discovery, tags, and the dts writer. */

import {
  renderComponentsDts as renderTagsDts,
  tagForProjectFile,
  type ComponentDtsBinding,
  type ComponentDtsEntry,
  type ComponentDtsSfcProps,
  type ComponentFramework,
} from "@spinjs/spin/compiler";
import { extractScript, stripScript } from "@spinjs/spinnaret/markup";
import { MINIMAL_ICONS } from "@spinjs/theme";
import { existsSync } from "node:fs";
import { mkdir, readFile, readdir, stat, writeFile } from "node:fs/promises";
import { basename, dirname, join, relative, resolve as resolvePath, sep } from "node:path";
import { brandSourceThemesDir, brandThemesDir, writeBrandFile, writeProjectBrandTypes } from "./brand-types.ts";
import { COMPONENTS_DIR, defaultPrefix } from "./facts.ts";
import { loadBrandMap } from "./brand-icons.ts";
import { isRecord } from "./brand.ts";
import { designSystemPrefixes, loadSpinIntegration, rewriteShippedSpecifiers, type LoadedSpinIntegration } from "./integration.ts";
import { resolveProjectDir } from "./resolve-dir.ts";
import { projectPrimitiveExports } from "./primitives.ts";

const PACKAGE_JSON = "package.json";
const COMPONENT_EXT = ".spin";
const LIB_COMPONENTS_DIR = join("lib", basename(COMPONENTS_DIR));
const SRC_DIR = "src";
const COMPONENTS_DTS = "spin-components.d.ts";
const ICONS_FILE = "icons.json";
const MAX_MANIFEST_DEPTH = 6;

const toPosix = (path: string): string => path.split(sep).join("/");
const relPosix = (root: string, abs: string): string => toPosix(relative(root, abs));
const readPackageJson = async (file: string): Promise<unknown> => {
  try {
    return JSON.parse(await readFile(file, "utf8")) as unknown;
  } catch {
    return undefined;
  }
};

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
  readonly specifierPrefix?: string;
  /** The paired stylesheet stage owns the brand files during a build. */
  readonly stylesheetStage?: boolean;
}

async function componentIconUpdate(
  root: string,
  content: string,
  loaded: LoadedSpinIntegration,
): Promise<{ dir: string; text: string } | undefined> {
  const names = new Set<string>();
  for (const match of content.matchAll(/\bicon\s*\(\s*["']([^"']+)["']/g)) {
    if (match[1]) names.add(match[1]);
  }
  if (names.size === 0) return;
  const brand = loaded.integration.brand ?? Object.keys(loaded.integration.themes)[0];
  if (brand === undefined) return;
  const sourceDir = brandSourceThemesDir(root, loaded.integration.dsRoot);
  const writeDir = brandThemesDir(root, loaded.integration.dsRoot);
  if (sourceDir !== writeDir) return;
  const served = await loadBrandMap(sourceDir, brand, MINIMAL_ICONS);
  for (const name of names) {
    if (Object.hasOwn(served.icons, name)) names.delete(name);
  }
  if (names.size === 0) return;

  const dir = join(writeDir, brand);
  const file = join(dir, ICONS_FILE);
  let document: Record<string, unknown> = {};
  let text: string | undefined;
  try {
    text = await readFile(file, "utf8");
  } catch (error) {
    if (!(error instanceof Error && "code" in error && error.code === "ENOENT")) throw error;
  }
  if (text !== undefined) {
    const parsed: unknown = JSON.parse(text);
    if (!isRecord(parsed)) {
      throw new Error(`${file}: expected a JSON object; the icon map was left untouched.`);
    }
    document = parsed;
  }
  const declared = document["icons"];
  if (declared !== undefined && !isRecord(declared)) {
    throw new Error(`${file}: "icons" must be an object; the icon map was left untouched.`);
  }
  const icons: Record<string, unknown> = { ...(declared ?? {}) };
  for (const name of names) {
    if (Object.hasOwn(icons, name)) throw new Error(`${file}: expected a string mapping for "${name}".`);
    icons[name] = `lucide:${name}`;
  }
  return { dir, text: `${JSON.stringify({ ...document, icons }, null, 2)}\n` };
}

export async function writeNewProjectComponent(root: string, file: string, content: string): Promise<void> {
  const target = join(root, file);
  await mkdir(dirname(target), { recursive: true });
  const loaded = await loadSpinIntegration(root).catch(() => undefined);
  const rewritten =
    loaded === undefined
      ? content
      : rewriteShippedSpecifiers(content, designSystemPrefixes(loaded.integration));
  const update = loaded && await componentIconUpdate(root, rewritten, loaded);
  try {
    await writeFile(target, rewritten, { encoding: "utf8", flag: "wx" });
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "EEXIST") {
      throw new Error(`Component already exists at ${file}; keep or move it before copying this example.`, { cause: error });
    }
    throw error;
  }
  if (update) await writeBrandFile(update.dir, ICONS_FILE, update.text);
}

/** Every `.spin` component under a directory, relative to the project root. */
export async function projectComponentFiles(
  root: string,
  componentsDir: string,
): Promise<string[]> {
  const resolved = await resolveProjectDir(root, componentsDir, "components");
  if (resolved.file) {
    return resolved.path.endsWith(COMPONENT_EXT) ? [relPosix(root, resolved.path)] : [];
  }
  const out: string[] = [];
  const walk = async (dir: string): Promise<void> => {
    let entries;
    try {
      entries = await readdir(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) await walk(full);
      else if (entry.isFile() && entry.name.endsWith(COMPONENT_EXT)) {
        out.push(relPosix(root, full));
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

/** Build resolution order; an explicit `componentsDir` option is the whole set. */
export async function resolveProjectComponentDirs(
  root: string,
  options: ProjectComponentsOptions = {},
): Promise<string[]> {
  let declared: string[];
  if (options.componentsDir !== undefined) {
    declared = [options.componentsDir];
  } else {
    declared = [];
    try {
      const { integration } = await loadSpinIntegration(root);
      const dirs = Array.isArray(integration.componentsDirs)
        ? integration.componentsDirs.filter((entry): entry is string => typeof entry === "string")
        : [];
      const dsRoot = typeof integration.dsRoot === "string" && integration.dsRoot !== ""
        ? integration.dsRoot
        : undefined;
      const fallback = typeof integration.componentsDir === "string" && integration.componentsDir !== ""
        ? integration.componentsDir
        : dsRoot === undefined
          ? COMPONENTS_DIR
          : join(dsRoot, "components");
      declared.push(...(dirs.length ? dirs : [fallback]));
    } catch {
      declared.push(COMPONENTS_DIR);
    }
    if (existsSync(join(root, LIB_COMPONENTS_DIR))) {
      declared.push(LIB_COMPONENTS_DIR);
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
 * Every registered `.spin` component in resolution order. A file under two
 * dirs is listed once (first dir); duplicate tags stay listed per file.
 */
export async function resolveProjectComponents(
  root: string,
  options: ProjectComponentsOptions = {},
): Promise<ProjectComponentEntry[]> {
  let prefix = options.prefix ?? options.fallbackPrefix;
  if (prefix === undefined) {
    try {
      const declared = (await loadSpinIntegration(root)).integration.prefix;
      if (typeof declared === "string" && declared !== "") prefix = declared;
    } catch {}
  }
  prefix ??= await prefixForFile(join(root, PACKAGE_JSON), options);
  const out: ProjectComponentEntry[] = [];
  const seen = new Set<string>();
  for (const dir of await resolveProjectComponentDirs(root, options)) {
    for (const file of await projectComponentFiles(root, dir)) {
      const abs = resolvePath(root, file);
      if (seen.has(abs)) continue;
      seen.add(abs);
      out.push({
        file: relPosix(root, abs),
        dir: relPosix(root, dir),
        name: relPosix(dir, abs).replace(/\.spin$/, ""),
        tag: tagForProjectFile(toPosix(abs), toPosix(dir), prefix),
      });
    }
  }
  return out;
}

/** The prefix a file's nearest named manifest declares, or `"app"`. */
export async function prefixForFile(
  file: string,
  options: ProjectComponentsOptions = {},
): Promise<string> {
  if (options.prefix !== undefined) return options.prefix;
  if (options.fallbackPrefix !== undefined) return options.fallbackPrefix;
  let dir = dirname(file);
  for (let depth = 0; depth < MAX_MANIFEST_DEPTH; depth++) {
    const manifest = await readPackageJson(join(dir, PACKAGE_JSON));
    const name =
      manifest !== null && typeof manifest === "object" && "name" in manifest
        ? manifest.name
        : undefined;
    if (typeof name === "string" && name.length > 0) return defaultPrefix(name);
    const parent = dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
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

/** Manifest frameworks, exactly as declared — empty when none or unreadable. */
export async function declaredProjectFrameworks(
  projectRoot: string,
): Promise<readonly ComponentFramework[]> {
  const manifest = await readPackageJson(join(projectRoot, PACKAGE_JSON));
  if (manifest === null || typeof manifest !== "object") return [];
  const depTable = (value: unknown): Record<string, unknown> =>
    value !== null && typeof value === "object" && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : {};
  const deps = {
    ...depTable("dependencies" in manifest ? manifest.dependencies : undefined),
    ...depTable("devDependencies" in manifest ? manifest.devDependencies : undefined),
    ...depTable("peerDependencies" in manifest ? manifest.peerDependencies : undefined),
  };
  const found: ComponentFramework[] = [];
  if ("react" in deps) found.push("react");
  if ("solid-js" in deps) found.push("@solidjs/web" in deps ? "solid2" : "solid");
  if ("svelte" in deps) found.push("svelte");
  if ("vue" in deps) found.push("vue");
  return found;
}

/** Manifest frameworks; unreadable/frameworkless manifests fall back to react+solid. */
async function projectFrameworks(projectRoot: string): Promise<readonly ComponentFramework[]> {
  const found = await declaredProjectFrameworks(projectRoot);
  return found.length > 0 ? found : ["react", "solid"];
}

export async function writeComponentDeclarations(
  out: string,
  body: string,
  projectRoot: string,
  options: ProjectComponentsOptions = {},
): Promise<void> {
  const dir = dirname(out);
  const primitiveExports = await projectPrimitiveExports(projectRoot);
  const loaded = await loadSpinIntegration(projectRoot);
  const prefixes = options.specifierPrefix === undefined
    ? designSystemPrefixes(loaded.integration)
    : [options.specifierPrefix];
  const moduleIds = (leaf: string): readonly string[] =>
    prefixes.map((prefix) => `${prefix}/${leaf}`);
  const primitiveBody = primitiveExports.map(({ binding, exported, file }) => {
    if (file === undefined) {
      return `  export const ${binding}: typeof import("@spinjs/spin/primitives").${exported};`;
    }
    // The file is `.primitive.ts`; the `.js` spelling maps back to it under
    // every moduleResolution without requiring allowImportingTsExtensions.
    const rel = relPosix(dir, resolvePath(projectRoot, file)).replace(/\.ts$/, ".js");
    const specifier = rel.startsWith(".") ? rel : `./${rel}`;
    return `  export const ${binding}: typeof import(${JSON.stringify(specifier)}).${exported};`;
  });
  if (!options.stylesheetStage) await writeProjectBrandTypes(projectRoot, loaded);
  const themesDir = brandThemesDir(projectRoot, loaded.integration.dsRoot);
  const reference = (file: string): string => {
    const rel = relPosix(dir, join(themesDir, file));
    return `/// <reference path="${rel.startsWith(".") ? rel : `./${rel}`}" />`;
  };
  const declarations = [
    [
      out,
      [
        `/// <reference path="./spin-virtual-modules.d.ts" />`,
        ...(prefixes.length > 0 ? [reference("tokens.d.ts"), reference("icons.d.ts")] : []),
        body,
      ].join("\n"),
    ],
    [
      join(dir, "spin-virtual-modules.d.ts"),
      [
        "// Generated by spin. Do not edit.",
        ...moduleIds("styles.css").map((id) => `declare module "${id}";`),
        ...moduleIds("components").map((id) => `declare module "${id}";`),
        ...moduleIds("primitives").flatMap((id) => [
          `declare module "${id}" {`,
          ...primitiveBody,
          "}",
        ]),
        'declare module "*.spin";',
        "",
      ].join("\n"),
    ],
  ] as const;
  await mkdir(dir, { recursive: true });
  for (const [file, content] of declarations) {
    let previous: string | undefined;
    try {
      previous = await readFile(file, "utf8");
    } catch (error) {
      if (!(error instanceof Error && "code" in error && error.code === "ENOENT")) throw error;
    }
    if (previous !== content) await writeFile(file, content);
  }
}

/** Write or refresh `src/spin-components.d.ts` (or `spin/components/components.d.ts` during build). */
export async function writeProjectComponentsDts(
  projectRoot: string,
  options: ProjectComponentsOptions = {},
  mode: { readonly onlyIfSrcExists?: boolean } = {},
): Promise<void> {
  const componentsDir = options.componentsDir ?? COMPONENTS_DIR;
  let srcIsDir = false;
  try {
    srcIsDir = (await stat(join(projectRoot, SRC_DIR))).isDirectory();
  } catch {
    srcIsDir = false;
  }
  if (mode.onlyIfSrcExists && !srcIsDir) return;
  const files = await projectComponentFiles(projectRoot, componentsDir);
  const probe = files.length > 0 ? join(projectRoot, files[0]!) : join(projectRoot, PACKAGE_JSON);
  const prefix = await prefixForFile(probe, options);
  const resolved = (await resolveProjectDir(projectRoot, componentsDir, "components")).path;
  const outEarly = srcIsDir
    ? join(projectRoot, SRC_DIR, COMPONENTS_DTS)
    : join(resolved, "components.d.ts");
  if (!srcIsDir) {
    try {
      if (!(await stat(resolved)).isDirectory()) return;
    } catch {
      return;
    }
  }
  const outDir = dirname(outEarly);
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
  await writeComponentDeclarations(outEarly, body, projectRoot, options);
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
  return Promise.all(
    sources.map(async ({ file, tag }) => {
      try {
        const html = await readFile(join(projectRoot, file), "utf8");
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
              const htmlDir = dirname(join(projectRoot, file));
              const absolute = resolvePath(htmlDir, importSource);
              const rebased = relPosix(outDir, absolute);
              importSource = rebased.startsWith(".") ? rebased : `./${rebased}`;
            }
            byLocal.set(local, { importSource, importedName });
          }
        }
        const bindings: ComponentDtsBinding[] = [];
        for (const call of script.calls) {
          const found = byLocal.get(call.factory);
          if (found === undefined) continue;
          const binding: ComponentDtsBinding = found;
          if (
            !bindings.some(
              (seen) =>
                seen.importSource === binding.importSource &&
                seen.importedName === binding.importedName
            )
          ) {
            bindings.push(binding);
          }
        }
        const sfcProps = script.propsDecl === undefined ? undefined : collectSfcProps(script, byLocal);
        return sfcProps === undefined ? { tag, bindings } : { tag, bindings, sfcProps };
      } catch {
        // Missing/unparseable SFC: declaration falls back to an untyped tag.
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
  const decl = script.propsDecl;
  if (decl === undefined) return { fields: [], imports: [], declarations: [] };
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
