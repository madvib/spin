/**
 * Dist build: compiled JS + declarations per publishable package.
 *
 * Invariants: `dist/` mirrors `src/`; export map mirrors `package.json`;
 * tsdown emits JS and d.ts in one pass with bare specifiers external;
 * cross-package relative specifiers become the sibling's npm subpath (no
 * subpath = build failure); compiled `.ts` specifiers become `.js`;
 * packages compile in dependency order.
 *
 * Usage: `bun run build:dist [package]`
 */

import { dirname, join, relative, resolve } from "node:path";
import {
  mkdir,
  rm,
  copyFile,
  chmod,
  stat,
  symlink,
  readdir,
  readFile,
  writeFile,
} from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { renderAuthoringSkill } from "../packages/dev/src/skill/authoring.ts";
import { renderSkill } from "../packages/dev/src/skill/index.ts";
import { importSpecifiers, reachableFiles } from "./dist-graph.ts";
import { build } from "tsdown";
import {
  resolveIncludes,
  tagForComponentSource,
  transformMarkup,
} from "../packages/runtime/src/compiler/transform.ts";

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const PACKAGES_DIR = join(REPO, "packages");
/** Where the rewritten copy of a package's sources lives while it compiles. */
const COPY_PREFIX = ".dist-";
const INTERNAL_PACKAGES = ["theme", "spinnaret", "primitives", "diagnostics", "server", "build"] as const;
/** Packages whose shipped skill is rendered (not the raw template). */
const SKILL_RENDERERS: Record<string, (template: string) => string> = {
  "@spinjs/dev": (template) => renderSkill(template),
};

/** Authoring skill files shipped rendered from the languages. */
const AUTHORING_SKILL_FILES = ["skill/references/primitives.md"];

/** A package's `package.json`, as far as the build cares. */
interface Manifest {
  readonly name: string;
  readonly version: string;
  /** Subpath → source file, both relative to the package directory. */
  readonly exports: Record<string, string>;
  /** Subpath → dist file, from `publishConfig.exports`. */
  readonly publishExports: Record<string, { types?: string; default?: string }>;
  /** Workspace dependencies, by package name. */
  readonly workspaceDeps: readonly string[];
  /** Declared bare dependencies (npm names a dist import may name). */
  readonly bareDeps: readonly string[];
}
async function readJson(path: string): Promise<Record<string, unknown>> {
  return JSON.parse(await readFile(path, "utf8"));
}

async function exists(path: string): Promise<boolean> {
  try {
    await stat(path);
    return true;
  } catch {
    return false;
  }
}

/** A package's `package.json`, reduced to what the build reads. */
async function loadManifest(dir: string): Promise<Manifest> {
  const raw = await readJson(join(dir, "package.json"));
  // `exports` (src) and `publishConfig.exports` (dist) are both read.
  const exports = (raw["exports"] ?? {}) as Record<
    string,
    string | { default?: string; types?: string }
  >;
  const subpaths: Record<string, string> = {};
  for (const [subpath, target] of Object.entries(exports)) {
    // Types-only exports (`.d.ts`, no runtime) ship declarations only.
    if (typeof target === "string") subpaths[subpath] = target;
    else if (target.default !== undefined) subpaths[subpath] = target.default;
    else if (target.types !== undefined) subpaths[subpath] = target.types;
  }
  const publishExports =
    (
      raw["publishConfig"] as
        | { exports?: Record<string, { types?: string; default?: string }> }
        | undefined
    )?.exports ?? {};
  const allDeps = {
    ...((raw["dependencies"] ?? {}) as Record<string, string>),
    ...((raw["peerDependencies"] ?? {}) as Record<string, string>),
  };
  return {
    name: raw["name"] as string,
    version: raw["version"] as string,
    exports: subpaths,
    publishExports,
    workspaceDeps: Object.entries(allDeps)
      .filter(([, range]) => range === "workspace:*")
      .map(([name]) => name),
    bareDeps: Object.keys(allDeps).filter((name) => allDeps[name] !== "workspace:*"),
  };
}

/** Publishable = non-empty `publishConfig.exports`. */
async function publishablePackages(): Promise<string[]> {
  const found: string[] = [];
  for (const entry of await readdir(PACKAGES_DIR, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    if (entry.name.startsWith(COPY_PREFIX)) continue;
    const dir = join(PACKAGES_DIR, entry.name);
    if (!(await exists(join(dir, "package.json")))) continue;
    const manifest = await loadManifest(dir);
    if (Object.keys(manifest.publishExports).length > 0) {
      found.push(entry.name);
    }
  }
  return found.sort();
}

/** Every file under a directory, relative to it. */
async function walk(dir: string): Promise<string[]> {
  const found: string[] = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      found.push(...(await walk(path)).map((sub) => join(entry.name, sub)));
    } else {
      found.push(entry.name);
    }
  }
  return found.sort();
}

/** The empty directories under a directory, deepest first. */
async function emptyDirs(dir: string): Promise<string[]> {
  const found: string[] = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const path = join(dir, entry.name);
    found.push(...(await emptyDirs(path)));
    if ((await readdir(path, { withFileTypes: true })).length === 0) {
      found.push(path);
    }
  }
  return found;
}

/** The import specifiers of a file, with the text around them. */
const SPECIFIER = /\b(?:from|import)\s*\(?\s*(["'])([^"']+)\1/g;

/** Comment ranges; the import scan skips them (doc examples name unresolved imports). */
const REGEX_AFTER = new Set(["", "(", "=", ",", "[", "{", ";", ":", "!", "&", "|", "?", "+", "-", "*", "%", "<", ">", "~", "^"]);
const REGEX_KEYWORDS = new Set(["return", "typeof", "case", "delete", "void", "in", "of", "new", "yield", "await", "else", "do"]);

function commentRanges(text: string): Array<readonly [number, number]> {
  const out: Array<readonly [number, number]> = [];
  let i = 0;
  let string: string | null = null;
  // A `/` opens a regex only where a value is expected (operator/punctuator or keyword).
  let prev = "";
  let prevWord = "";
  let word = "";
  const noteWord = (): void => {
    if (word !== "") {
      prevWord = word;
      word = "";
    }
  };
  while (i < text.length) {
    const char = text[i] as string;
    // Doc blocks are skipped whole; backticks inside must not enter string mode.
    if (string === null && char === "/" && text[i + 1] === "*" && text[i + 2] === "*") {
      noteWord();
      const end = text.indexOf("*/", i + 3);
      const stop = end === -1 ? text.length : end + 2;
      out.push([i, stop]);
      i = stop;
      continue;
    }
    if (string !== null) {
      if (char === "\\") {
        i += 2;
        continue;
      }
      if (char === string) {
        string = null;
        prev = "x";
        prevWord = "";
      }
      i += 1;
      continue;
    }
    if (char === '"' || char === "'" || char === "`") {
      noteWord();
      string = char;
      i += 1;
      continue;
    }
    if (char === "/" && text[i + 1] === "/") {
      noteWord();
      const end = text.indexOf("\n", i);
      const stop = end === -1 ? text.length : end;
      out.push([i, stop]);
      i = stop;
      continue;
    }
    if (char === "/" && text[i + 1] === "*") {
      noteWord();
      const end = text.indexOf("*/", i + 2);
      const stop = end === -1 ? text.length : end + 2;
      out.push([i, stop]);
      i = stop;
      continue;
    }
    if (char === "/" && (REGEX_AFTER.has(prev) || REGEX_KEYWORDS.has(word) || REGEX_KEYWORDS.has(prevWord))) {
      i += 1;
      let inClass = false;
      while (i < text.length) {
        const c = text[i] as string;
        if (c === "\\") {
          i += 2;
          continue;
        }
        if (c === "[") inClass = true;
        else if (c === "]") inClass = false;
        else if (c === "/" && !inClass) {
          i += 1;
          break;
        } else if (c === "\n") break;
        i += 1;
      }
      while (i < text.length && /[a-z]/.test(text[i] as string)) i += 1;
      prev = "x";
      prevWord = "";
      word = "";
      continue;
    }
    if (/[A-Za-z0-9_$]/.test(char)) {
      word += char;
      prev = char;
    } else if (!/\s/.test(char)) {
      noteWord();
      prev = char;
    }
    i += 1;
  }
  return out;
}

/** Sibling npm subpath for `target`, or null if not exported (build fails). */
function siblingSubpath(target: string, siblingDir: string, sibling: Manifest): string | null {
  for (const [subpath, file] of Object.entries(sibling.exports)) {
    if (resolve(siblingDir, file) === target) {
      return subpath === "." ? "." : subpath;
    }
  }
  return null;
}

/** The package a file belongs to, by which package directory holds it. */
function owningPackage(target: string, packages: readonly string[]): string | null {
  for (const name of packages) {
    const dir = join(PACKAGES_DIR, name);
    if (target.startsWith(dir + "/")) return name;
  }
  return null;
}

/**
 * Dist specifier for an import: in-package keeps shape, cross-package
 * becomes sibling subpath, bare stays bare. `compiled` drops `.ts`->`.js`.
 */
function rewriteSpecifier(
  specifier: string,
  fromFile: string,
  toFile: string,
  boundary: string,
  manifests: Map<string, Manifest>,
  internalManifests: Map<string, Manifest>,
  copySrc: string | null,
  compiled: boolean,
  text: string,
): string {
  // Compiled examples run after bundling, which folds the internal barrel into the public runtime.
  if (compiled && specifier === "@spinjs/spinnaret/runtime") return "@spinjs/spin";
  if (copySrc !== null && specifier.startsWith("@spinjs/")) {
    for (const [internalDir, internal] of internalManifests) {
      if (specifier === internal.name || specifier.startsWith(internal.name + "/")) {
        const sub =
          specifier === internal.name ? "." : "./" + specifier.slice(internal.name.length + 1);
        const exported = internal.exports[sub];
        if (exported === undefined) {
          throw new Error(
            `${relative(REPO, fromFile)} imports ${specifier}, which ${internal.name} does not export`,
          );
        }
        const relInSrc = exported.replace(/^\.\/src\//, "");
        const destTarget = join(copySrc, "_internal", internalDir, relInSrc);
        let rel = relative(dirname(toFile), destTarget).replaceAll("\\", "/");
        if (!rel.startsWith(".")) rel = `./${rel}`;
        if (compiled && /\.tsx?$/.test(rel)) rel = rel.replace(/\.tsx?$/, ".js");
        return rel;
      }
    }
  }
  if (!specifier.startsWith("./") && !specifier.startsWith("../")) {
    return specifier;
  }
  const target = resolve(dirname(fromFile), specifier);
  if (copySrc !== null) {
    const internalOwner = owningPackage(target, [...internalManifests.keys()]);
    if (
      internalOwner !== null &&
      target === join(PACKAGES_DIR, internalOwner, "package.json")
    ) {
      const destTarget = join(copySrc, "_internal", internalOwner, "package.json");
      let rel = relative(dirname(toFile), destTarget).replaceAll("\\", "/");
      if (!rel.startsWith(".")) rel = `./${rel}`;
      return rel;
    }
  }
  if (target.startsWith(boundary + "/")) {
    if (!compiled || !/\.tsx?$/.test(specifier)) return specifier;
    return specifier.replace(/\.tsx?$/, ".js");
  }
  if (copySrc !== null) {
    const internalOwner = owningPackage(target, [...internalManifests.keys()]);
    if (internalOwner !== null) {
      const relInSrc = relative(join(PACKAGES_DIR, internalOwner, "src"), target);
      const destTarget = join(copySrc, "_internal", internalOwner, relInSrc);
      let rel = relative(dirname(toFile), destTarget).replaceAll("\\", "/");
      if (!rel.startsWith(".")) rel = `./${rel}`;
      if (compiled && /\.tsx?$/.test(rel)) rel = rel.replace(/\.tsx?$/, ".js");
      return rel;
    }
  }
  const owner = owningPackage(target, [...manifests.keys()]);
  if (owner === null) {
    throw new Error(
      `${relative(REPO, fromFile)} imports ${specifier}, which leaves the ` +
        `workspace's packages and has no package to name it under`,
    );
  }
  const sibling = manifests.get(owner)!;
  const subpath = siblingSubpath(target, join(PACKAGES_DIR, owner), sibling);
  if (subpath === null) {
    const lines = text.split("\n");
    const at = lines.findIndex((line) => line.includes(specifier));
    const context = at === -1 ? "" : lines.slice(Math.max(0, at - 2), at + 3).join("\n");
    throw new Error(
      `${relative(REPO, fromFile)} imports ${specifier}, but ` +
        `${sibling.name} does not export it — add it to that package's ` +
        `exports before shipping a dist\n---\n${context}\n---`,
    );
  }
  return subpath === "." ? sibling.name : `${sibling.name}/${subpath.replace(/^\.\//, "")}`;
}

/** Rewrite the specifiers of a file, leaving documentation alone. */
function rewriteFile(
  text: string,
  fromFile: string,
  toFile: string,
  boundary: string,
  manifests: Map<string, Manifest>,
  internalManifests: Map<string, Manifest>,
  copySrc: string | null,
  compiled: boolean,
): string {
  const comments = commentRanges(text);
  const inside = (index: number): boolean =>
    comments.some(([start, stop]) => index >= start && index < stop);
  let out = "";
  let cursor = 0;
  for (const match of text.matchAll(SPECIFIER)) {
    const whole = match[0];
    const specifier = match[2] as string;
    const index = match.index ?? 0;
    out += text.slice(cursor, index);
    if (inside(index)) {
      out += whole;
    } else {
      const rewritten = rewriteSpecifier(
        specifier,
        fromFile,
        toFile,
        boundary,
        manifests,
        internalManifests,
        copySrc,
        compiled,
        text,
      );
      out += whole.replace(specifier, rewritten);
    }
    cursor = index + whole.length;
  }
  return out + text.slice(cursor);
}

/** External-specifier matchers (name + subpaths) so tsdown does not bundle them. */
function bareExternals(manifest: Manifest): RegExp[] {
  const workspace = manifest.name === "@spinjs/dev"
    ? /^@spinjs\/(?:dev(?=\/|$)|spin(?=\/|$)(?!\/compiler$))/
    : /^@spinjs\/(?:spin|dev)(?=\/|$)/;
  const out = [/^node:/, workspace];
  for (const name of manifest.bareDeps) {
    out.push(new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?=/|$)`));
  }
  return out;
}

/** A package ready to be compiled. */
interface Prepared {
  /** The package directory. */
  readonly dir: string;
  /** The copy of its sources the compile reads. */
  readonly copyDir: string;
  /** The copy's `src` directory. */
  readonly copySrc: string;
  /** The manifest the copy's config and tsconfig are written from. */
  readonly manifest: Manifest;
  /** The exported surface, as source files. */
  readonly entryFiles: string[];
  /** The exports that are declarations in their own right. */
  readonly declarationExports: string[];
}

/** Copy sources beside the package (relative manifest targets still resolve); rewrite cross-package imports. */
async function prepare(
  name: string,
  manifests: Map<string, Manifest>,
  internalManifests: Map<string, Manifest>,
): Promise<Prepared> {
  const dir = join(PACKAGES_DIR, name);
  const manifest = manifests.get(name)!;
  const copyDir = join(PACKAGES_DIR, `${COPY_PREFIX}${name}`);
  const copySrc = join(copyDir, "src");

  await rm(copyDir, { recursive: true }).catch(() => {});
  await mkdir(copySrc, { recursive: true });

  const entryFiles: string[] = [];
  const declarationExports: string[] = [];
  for (const file of Object.values(manifest.exports)) {
    if (file.endsWith(".d.ts")) declarationExports.push(file);
    else entryFiles.push(file);
  }

  const internalCopySrc = name === "dev" || name === "runtime" ? copySrc : null;
  // The copy, with the cross-package imports pointed at their subpaths.
  for (const file of await walk(join(dir, "src"))) {
    const from = join(dir, "src", file);
    const to = join(copySrc, file);
    await mkdir(dirname(to), { recursive: true });
    if (!/\.tsx?$/.test(file)) {
      await copyFile(from, to);
      continue;
    }
    const text = await readFile(from, "utf8");
    const rewritten = /\.test\.tsx?$/.test(file)
      ? text
      : rewriteFile(text, from, to, dir, manifests, internalManifests, internalCopySrc, false);
    await writeFile(to, rewritten);
  }

  const internalsFor: readonly string[] =
    name === "dev" ? INTERNAL_PACKAGES : name === "runtime" ? ["spinnaret", "theme", "primitives"] : [];
  if (internalsFor.length > 0) {
    for (const internalName of internalsFor) {
      const internalDir = join(PACKAGES_DIR, internalName);
      for (const file of await walk(join(internalDir, "src"))) {
        if (/\.test\.tsx?$/.test(file)) continue;
        const from = join(internalDir, "src", file);
        const to = join(copySrc, "_internal", internalName, file);
        await mkdir(dirname(to), { recursive: true });
        if (!/\.tsx?$/.test(file)) {
          await copyFile(from, to);
          continue;
        }
        const text = await readFile(from, "utf8");
        const rewritten = rewriteFile(
          text,
          from,
          to,
          internalDir,
          manifests,
          internalManifests,
          copySrc,
          false,
        );
        await writeFile(to, rewritten);
      }
    }
  }
  for (const internalName of internalsFor) {
    await copyFile(
      join(PACKAGES_DIR, internalName, "package.json"),
      join(copySrc, "_internal", internalName, "package.json"),
    );
  }
  // Link the package's `node_modules` under the copy (bare deps resolve via the member, not root).
  await rm(join(copyDir, "node_modules"), { recursive: true }).catch(() => {});
  try {
    await symlink(join(dir, "node_modules"), join(copyDir, "node_modules"));
  } catch {
    // A package with no installed dependencies needs no link.
  }

  // Sources read `../../skill/*.md?raw`; carry `skill/` beside the copy's `src/`.
  const skillSrc = join(dir, "skill");
  if (await exists(skillSrc)) {
    const skillDest = join(copyDir, "skill");
    await mkdir(skillDest, { recursive: true });
    for (const file of await walk(skillSrc)) {
      const target = join(skillDest, file);
      await mkdir(dirname(target), { recursive: true });
      await copyFile(join(skillSrc, file), target);
    }
  }

  // Copy carries a tsconfig (entries as roots) or the declaration program emits nothing.
  await writeFile(
    join(copyDir, "tsconfig.json"),
    JSON.stringify(
      {
        compilerOptions: {
          target: "esnext",
          module: "esnext",
          moduleResolution: "bundler",
          jsx: "preserve",
          strict: true,
          skipLibCheck: true,
          allowImportingTsExtensions: true,
          resolveJsonModule: true,
          declaration: true,
        },
        files: entryFiles.map((file) => file.replace(/^\.\//, "")),
      },
      null,
      2,
    ),
  );
  // Minimal manifest stand-in for tsgo module-shape discovery.
  await writeFile(
    join(copyDir, "package.json"),
    JSON.stringify({ name: manifest.name, private: true, type: "module" }, null, 2),
  );

  return { dir, copyDir, copySrc, manifest, entryFiles, declarationExports };
}

/** The files the package's publish map names, as paths under the dist. */
function publishedTargets(prepared: Prepared): string[] {
  const targets: string[] = [];
  for (const target of Object.values(prepared.manifest.publishExports)) {
    if (target.default !== undefined) targets.push(target.default.replace(/^\.\/dist\//, ""));
    if (target.types !== undefined) targets.push(target.types.replace(/^\.\/dist\//, ""));
  }
  if (targets.length > 0) return targets;
  for (const file of prepared.entryFiles) {
    const module = file.replace(/^\.\/src\//, "").replace(/\.tsx?$/, ".js");
    targets.push(module);
    targets.push(module.replace(/\.js$/, ".d.ts"));
  }
  for (const file of prepared.declarationExports) {
    targets.push(file.replace(/^\.\/src\//, ""));
  }
  return targets;
}

interface Built {
  readonly name: string;
  readonly files: number;
}

/** `?raw` loader: resolve against importer, load file text as default export. */
function rawLoader(): {
  name: string;
  resolveId(id: string, importer: string | undefined): string | undefined;
  load(id: string): Promise<string | undefined>;
} {
  return {
    name: "spin-raw",
    resolveId(id, importer) {
      if (!id.endsWith("?raw")) return undefined;
      if (importer === undefined) return undefined;
      const dir = importer.slice(0, importer.lastIndexOf("/"));
      const target = join(dir, id.slice(0, -"?raw".length));
      return target.endsWith(".css") ? `\0spin-raw:${target}` : target;
    },
    async load(id) {
      const target = id.startsWith("\0spin-raw:") ? id.slice("\0spin-raw:".length) : id;
      if (
        !target.endsWith(".spin") &&
        !target.endsWith(".html") &&
        !target.endsWith(".md") &&
        !target.endsWith(".css")
      ) {
        return undefined;
      }
      try {
        return `export default ${JSON.stringify(await readFile(target, "utf8"))};`;
      } catch {
        return undefined;
      }
    },
  };
}

async function writeCompiledExamples(
  dist: string,
  srcBase: string,
  packageDir: string,
  manifests: Map<string, Manifest>,
  internalManifests: Map<string, Manifest>,
): Promise<string[]> {
  const imports: string[] = [];
  for (const file of await walk(srcBase)) {
    if (!/\/examples\/[^/]+\.spin$/.test(file)) continue;
    const sourcePath = join(srcBase, file);
    const target = join(dist, file.replace(/\.spin$/, ".js"));
    const source = await resolveIncludes(await readFile(sourcePath, "utf8"), sourcePath, (path) =>
      readFile(path, "utf8"),
    );
    const code = transformMarkup(source, {
      id: `${sourcePath}?spin-component`,
      tag: tagForComponentSource(sourcePath, srcBase, "spin"),
      actions: { imports: "", entries: [] },
    });
    const rewritten = rewriteFile(
      code,
      sourcePath,
      target,
      packageDir,
      manifests,
      internalManifests,
      dist,
      true,
    );
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, rewritten);
    imports.push(`import ${JSON.stringify(`./${file.replace(/\.spin$/, ".js")}`)};`);
  }
  return imports;
}

/** Compile one package's dist. */

async function buildPackage(
  name: string,
  manifests: Map<string, Manifest>,
  internalManifests: Map<string, Manifest>,
): Promise<Built> {
  const prepared = await prepare(name, manifests, internalManifests);
  const { dir, copyDir, copySrc, manifest } = prepared;
  const dist = join(dir, "dist");

  try {
    // tsdown: JS + d.ts in one pass; `unbundle` keeps one file per module so every named import resolves in-dist; bare specifiers external.
    const outDir = join(copyDir, "out");
    await mkdir(outDir, { recursive: true });
    const entry = Object.fromEntries(
      prepared.entryFiles
        .filter((file) => file.startsWith("./src/"))
        .map((file) => {
          const rel = file.slice("./src/".length);
          return [rel.replace(/\.tsx?$/, ""), join(copySrc, rel)];
        }),
    );
    await build({
      entry,
      outDir,
      cwd: copyDir,
      dts: true,
      format: ["esm"],
      sourcemap: true,
      outExtensions: () => ({ js: ".js", dts: ".d.ts" }),
      unbundle: true,
      // The peer compiler must resolve the same parser as the staged tooling.
      alias: {
        "@spinjs/spinnaret/markup": join(copySrc, "_internal", "spinnaret", "markup", "index.ts"),
      },
      deps: {
        neverBundle: bareExternals(manifest),
        ...(manifest.name === "@spinjs/dev"
          ? {
              alwaysBundle: [/^@spinjs\/spin\/compiler$/],
              dts: {
                alwaysBundle: [],
                neverBundle: [...bareExternals(manifest), /^@spinjs\/spin(?=\/|$)/],
              },
            }
          : {}),
      },
      plugins: [rawLoader()],
      // `jsx:preserve`: `.tsx` is Solid source; the consumer's Solid plugin compiles it (default runtime would emit undeclared react imports).
      inputOptions: { transform: { jsx: "preserve" } },
    });
    console.error(`  ${name}: tsdown written`);

    // Assemble beside the copy; a failed build leaves no half-written dist.
    await rm(dist, { recursive: true }).catch(() => {});
    await mkdir(dist, { recursive: true });
    for (const file of await walk(outDir)) {
      const target = join(dist, file);
      await mkdir(dirname(target), { recursive: true });
      await copyFile(join(outDir, file), target);
    }

    // Shipped skill is the rendered copy, written in place.
    const skillFile = join(dir, "skill", "SKILL.md");
    const renderer = SKILL_RENDERERS[manifest.name];
    if (renderer && (await exists(skillFile))) {
      await writeFile(skillFile, renderer(await readFile(skillFile, "utf8")));
    }
    if (manifest.name === "@spinjs/dev") {
      for (const file of AUTHORING_SKILL_FILES) {
        const path = join(dir, file);
        if (await exists(path)) {
          await writeFile(path, renderAuthoringSkill(await readFile(path, "utf8")));
        }
      }
    }

    // `.d.ts` sources tsdown does not compile: copy from the rewritten copy, `.d.ts` specifiers -> `.js`.
    for (const file of await walk(copySrc)) {
      if (!file.endsWith(".d.ts")) continue;
      const target = join(dist, file);
      await mkdir(dirname(target), { recursive: true });
      const rawDts = await readFile(join(copySrc, file), "utf8");
      const emittedDts = rawDts.replace(
        /((?:from|import)\s*\(?\s*["'])(\.\.?\/[^"']+?)\.d\.ts(["'])/g,
        "$1$2.js$3",
      );
      await writeFile(target, emittedDts);
    }

    // Types-only declarations name a `.js` module tsdown never writes; ship it as an empty module.
    for (const file of await walk(dist)) {
      if (!file.endsWith(".d.ts")) continue;
      const js = file.replace(/\.d\.ts$/, ".js");
      if (await exists(join(dist, js))) continue;
      let wanted = false;
      for (const other of await walk(dist)) {
        if (!other.endsWith(".js") && !other.endsWith(".d.ts")) continue;
        const text = await readFile(join(dist, other), "utf8");
        for (const specifier of importSpecifiers(text)) {
          if (!specifier.startsWith(".")) continue;
          const next = relative(dist, resolve(dirname(join(dist, other)), specifier));
          if (next === js) {
            wanted = true;
            break;
          }
        }
        if (wanted) break;
      }
      if (!wanted) continue;
      await writeFile(join(dist, js), "export {};\n");
    }

    // Rewrite recorded copy paths to source paths. No specifier scan: tsdown already emitted final specifiers; the copy was rewritten in `prepare`.
    for (const file of await walk(dist)) {
      if (!file.endsWith(".js") && !file.endsWith(".d.ts")) continue;
      const path = join(dist, file);
      const text = await readFile(path, "utf8");
      await writeFile(
        path,
        text.replaceAll(relative(REPO, copySrc), relative(REPO, join(dir, "src"))),
      );
    }

    if (manifest.name === "@spinjs/spin") {
      const srcBase = join(dir, "src");
      await writeCompiledExamples(dist, srcBase, dir, manifests, internalManifests);
    }

    // Prune files unreachable from the public surface. Compiled examples are
    // addressed by path through the plugin, not the export map, so they seed
    // reachability themselves.
    const exampleFiles = (await walk(dist)).filter((f) => /\/examples\/[^/]+\.js$/.test(f));
    const reachable = await reachableFiles(dist, [
      ...Object.values(publishedTargets(prepared)),
      ...exampleFiles,
    ]);
    for (const file of await walk(dist)) {
      if (reachable.has(file)) continue;
      await rm(join(dist, file));
    }
    for (const dir of await emptyDirs(dist)) {
      await rm(dir).catch(() => {});
    }
    // Bins need shebang + exec bit for `node_modules/.bin` links.
    await markBins(dir);

    // `@spinjs/dev` serves `/__spin/studio` from this copy; missing bundle = build failure.
    if (manifest.name === "@spinjs/dev") {
      const built = join(REPO, "apps", "studio", "dist");
      const shipped = join(dist, "studio");
      if (!(await exists(join(built, "workbench", "workbench.js")))) {
        throw new Error(
          "[spin] studio workbench bundle missing: run bun run build:workbench first",
        );
      }
      await rm(shipped, { recursive: true }).catch(() => {});
      await mkdir(shipped, { recursive: true });
      for (const file of await walk(built)) {
        const target = join(shipped, file);
        await mkdir(dirname(target), { recursive: true });
        await copyFile(join(built, file), target);
      }
      const runtimeBase = join(REPO, "packages", "runtime", "src");
      for (const file of await walk(runtimeBase)) {
        if (!/\/examples\/[^/]+\.spin$/.test(file)) continue;
        const target = join(dist, "spin-examples", file);
        await mkdir(dirname(target), { recursive: true });
        await copyFile(join(runtimeBase, file), target);
      }
    }
    if (manifest.name === "@spinjs/spin") {
      const srcBase = join(REPO, "packages", "runtime", "src");
      for (const file of await walk(srcBase)) {
        if (!/\/examples\/[^/]+\.spin$/.test(file)) continue;
        const target = join(dist, file);
        await mkdir(dirname(target), { recursive: true });
        // Shipped example beside compiled dist: `.ts` imports -> emitted `.js`.
        const text = await readFile(join(srcBase, file), "utf8");
        await writeFile(
          target,
          text.replace(/from\s*(["'])(\.\.?\/[^"']+?)\.ts\1/g, "from $1$2.js$1"),
        );
      }
    }
    return { name: manifest.name, files: (await walk(dist)).length };
  } finally {
    await rm(copyDir, { recursive: true }).catch(() => {});
  }
}

/** Give manifest bins a shebang (if absent) and the exec bit. */
async function markBins(dir: string): Promise<void> {
  const manifest = await readJson(join(dir, "package.json"));
  const bins = manifest["bin"];
  const targets =
    typeof bins === "string" ? [bins] : Object.values((bins ?? {}) as Record<string, string>);
  for (const target of targets) {
    const path = join(dir, target);
    if (!(await exists(path))) continue;
    const text = await readFile(path, "utf8");
    if (!text.startsWith("#!")) {
      await writeFile(path, `#!/usr/bin/env node\n${text}`);
    }
    await chmod(path, 0o755);
  }
}
/** Dependency order (deps first), matching install order. */
function dependencyOrder(names: readonly string[], manifests: Map<string, Manifest>): string[] {
  // Bridge workspace names (`@spinjs/theme`) to directory names (`theme`).
  const dirOf = new Map([...manifests].map(([dir, manifest]) => [manifest.name, dir] as const));
  const deps = new Map<string, Set<string>>();
  for (const name of names) {
    const manifest = manifests.get(name)!;
    deps.set(
      name,
      new Set(
        manifest.workspaceDeps
          .map((dep) => dirOf.get(dep))
          .filter((dep): dep is string => dep !== undefined && dep !== name && names.includes(dep)),
      ),
    );
  }

  const ordered: string[] = [];
  const visiting = new Set<string>();
  const done = new Set<string>();
  const visit = (name: string): void => {
    if (done.has(name) || visiting.has(name)) return;
    visiting.add(name);
    for (const dep of deps.get(name) ?? []) visit(dep);
    visiting.delete(name);
    done.add(name);
    ordered.push(name);
  };
  for (const name of names) visit(name);
  return ordered;
}

async function main(): Promise<void> {
  const only = process.argv.slice(2)[0];
  const names = await publishablePackages();
  const selected = only ? names.filter((name) => name === only) : names;
  if (selected.length === 0) {
    throw new Error(
      only
        ? `no publishable package named ${only} (publishable: ${names.join(", ")})`
        : "no publishable packages found",
    );
  }

  const manifests = new Map<string, Manifest>();
  for (const name of names) {
    manifests.set(name, await loadManifest(join(PACKAGES_DIR, name)));
  }
  const internalManifests = new Map<string, Manifest>();
  for (const name of INTERNAL_PACKAGES) {
    internalManifests.set(name, await loadManifest(join(PACKAGES_DIR, name)));
  }

  for (const name of dependencyOrder(selected, manifests)) {
    const built = await buildPackage(name, manifests, internalManifests);
    console.log(
      `built ${built.name} — ${built.files} files in ` +
        relative(REPO, join(PACKAGES_DIR, name, "dist")),
    );
  }
}

/**
 * Packed manifest: `publishConfig.exports` promoted to `exports`.
 * Invariant: packed subpaths resolve to shipped `dist/`, never `src/`.
 */
export function packManifestOf(
  raw: Record<string, unknown>,
  versions: ReadonlyMap<string, string>,
): Record<string, unknown> | undefined {
  const publishExports = (raw["publishConfig"] as { exports?: unknown } | undefined)?.exports;
  if (publishExports === undefined) return undefined;
  const internalNames = new Set(INTERNAL_PACKAGES.map((dir) => `@spinjs/${dir}`));
  const pin = (deps: Record<string, string> | undefined): Record<string, string> | undefined => {
    if (deps === undefined) return undefined;
    const out: Record<string, string> = {};
    for (const [dep, range] of Object.entries(deps)) {
      // Internal layers bundle in-dist; never depend on unpublished packages.
      if (internalNames.has(dep)) continue;
      out[dep] = range === "workspace:*" && versions.has(dep) ? versions.get(dep)! : range;
    }
    return out;
  };
  const next: Record<string, unknown> = { ...raw };
  next["exports"] = publishExports;
  // `access: public` travels with the package (scoped tarballs default restricted).
  const { exports: _exports, ...publishRest } =
    (raw["publishConfig"] as Record<string, unknown> | undefined) ?? {};
  if (Object.keys(publishRest).length > 0) {
    next["publishConfig"] = publishRest;
  } else {
    delete next["publishConfig"];
  }
  const dependencies = pin(raw["dependencies"] as Record<string, string> | undefined);
  const peerDependencies = pin(raw["peerDependencies"] as Record<string, string> | undefined);
  if (dependencies !== undefined) next["dependencies"] = dependencies;
  if (peerDependencies !== undefined) next["peerDependencies"] = peerDependencies;
  return next;
}

if (import.meta.main) {
  await main();
}
