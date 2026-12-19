/**
 * The export map check — the built package against the source package.
 *
 * A package's `package.json` says what it exports to the workspace (`exports`
 * → `./src/...`) and what it ships to npm (`publishConfig.exports` → `./dist/...`).
 * The two must name the same subpaths with the same `./src/` → `./dist/`
 * mapping, and the dist must have what the map promises. This checks all
 * three, because a manifest that disagrees with the code is the same defect
 * whether it is wrong about a subpath, a file that is not there, or a file
 * that is there for nobody.
 *
 * The checks:
 *
 * - The subpaths are the same set. Not more, not fewer.
 * - Every subpath resolves: the types it names and the module it names are
 *   both in the dist.
 * - Nothing extra ships: every file in the dist is reachable from a
 *   subpath, by import.
 * - The name and the version are the same in both manifests.
 * - The dependencies are the ones the dist imports — no more, no less.
 *
 * Usage: `bun run check:dist`
 */

import { dirname, join, relative, resolve } from "node:path";
import { readdir, readFile, stat } from "node:fs/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import { importSpecifiers, reachableFiles } from "./dist-graph.ts";
import { renderAuthoringSkill } from "../packages/dev/src/skill/authoring.ts";
import { renderSkill } from "../packages/dev/src/skill/index.ts";

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const PACKAGES_DIR = join(REPO, "packages");

interface Manifest {
  readonly name: string;
  readonly version: string;
  readonly exports: Record<string, string>;
  readonly dependencies?: Record<string, string>;
  readonly peerDependencies?: Record<string, string>;
  readonly files?: string[];
  readonly sideEffects?: readonly string[];
  readonly publishConfig?: {
    readonly exports?: Record<string, { types?: string; default?: string }>;
  };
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

/** Every file under a directory, relative to it; a missing dir walks empty. */
async function walk(dir: string): Promise<string[]> {
  const found: string[] = [];
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return found;
  }
  for (const entry of entries) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      found.push(...(await walk(path)).map((sub) => join(entry.name, sub)));
    } else {
      found.push(entry.name);
    }
  }
  return found.sort();
}

/** The packages that ship: the ones whose manifest carries `publishConfig.exports`. */
async function publishablePackages(): Promise<string[]> {
  const found: string[] = [];
  for (const entry of await readdir(PACKAGES_DIR, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    if (entry.name.startsWith(".dist-")) continue;
    const raw = await readJson(join(PACKAGES_DIR, entry.name, "package.json")).catch(() => null);
    if (raw === null) continue;
    const published = (raw["publishConfig"] as { exports?: object } | undefined)?.exports;
    if (published !== null && typeof published === "object" && Object.keys(published).length > 0) {
      found.push(entry.name);
    }
  }
  return found.sort();
}

class Findings {
  readonly problems: string[] = [];

  fail(message: string): void {
    this.problems.push(message);
  }
}

const VENT_ALLOWED_BUILTINS = new Set(["node:path"]);
const VENT_FORBIDDEN_PACKAGES = [
  "@iconify-json/",
  "@modelcontextprotocol/",
  "@orpc/",
  "hono",
  "oxc-parser",
  "unplugin",
  "zod",
];

async function checkVentBoundary(
  name: string,
  dist: string,
  texts: ReadonlyMap<string, string>,
  findings: Findings,
): Promise<void> {
  if (name !== "dev") return;
  // Walk runtime JS imports only: `.d.ts` companions pull type-only barrel
  // files that never load in browser bundlers.
  const visited = new Set<string>();
  const queue: string[] = ["plugin/vent.js"];
  while (queue.length > 0) {
    const file = queue.pop()!;
    if (visited.has(file)) continue;
    visited.add(file);
    const text = texts.get(file);
    if (text === undefined) continue;
    const abs = join(dist, file);
    for (const specifier of importSpecifiers(text)) {
      if (specifier.startsWith(".")) {
        const next = relative(dist, resolve(dirname(abs), specifier));
        if (next.endsWith(".js") && texts.has(next)) queue.push(next);
        continue;
      }
      if (specifier.startsWith("node:") && !VENT_ALLOWED_BUILTINS.has(specifier)) {
        findings.fail(
          `${name}: ./vent reaches ${file}, which imports forbidden builtin ${specifier}`,
        );
      }
      if (
        VENT_FORBIDDEN_PACKAGES.some(
          (prefix) => specifier === prefix || specifier.startsWith(prefix),
        )
      ) {
        findings.fail(
          `${name}: ./vent reaches ${file}, which imports server-only dependency ${specifier}`,
        );
      }
    }
  }
}

async function checkExampleRegistration(
  name: string,
  pkg: Manifest,
  findings: Findings,
): Promise<void> {
  if (name !== "runtime") return;
  if (!pkg.sideEffects?.includes("./dist/*/examples/*.js")) {
    findings.fail(`${name}: compiled examples are not marked as side effects`);
  }

  const dir = join(PACKAGES_DIR, name);
  const src = join(dir, "src");
  const machineStems = (await walk(src))
    .filter((file) => /\/examples\/[^/]+\.spin$/.test(file))
    .map((file) => {
      const parts = file.split(/[\\/]/);
      return {
        machine: parts.at(-3) ?? "",
        stem: parts.at(-1)?.replace(/\.spin$/, "") ?? "",
      };
    });
  const expected = machineStems.map(({ machine, stem }) => `${machine}-${stem}`);
  const registered = new Set<string>();
  class RegisteredElement {}
  const registry = {
    get: (tag: string) => (registered.has(tag) ? RegisteredElement : undefined),
    define: (tag: string) => registered.add(tag),
  };
  const previousElement = globalThis.HTMLElement;
  const previousRegistry = globalThis.customElements;
  globalThis.HTMLElement = RegisteredElement as unknown as typeof HTMLElement;
  globalThis.customElements = registry as unknown as CustomElementRegistry;
  try {
    let index = 0;
    for (const { machine, stem } of machineStems) {
      const entry = join(dir, "dist", machine, "examples", `${stem}.js`);
      await import(`${pathToFileURL(entry).href}?spin-dist-check-${index++}`);
    }
  } catch (error) {
    findings.fail(`${name}: a packed example failed to load: ${String(error).slice(0, 120)}`);
  } finally {
    globalThis.HTMLElement = previousElement;
    globalThis.customElements = previousRegistry;
  }
  const missing = expected.filter((tag) => !registered.has(tag));
  if (missing.length > 0) {
    findings.fail(
      `${name}: packed examples register ${expected.length - missing.length} ` +
        `of ${expected.length} example elements; missing ${missing.slice(0, 5).join(", ")}`,
    );
  }
}

/** Check one package. */
async function checkPackage(name: string, findings: Findings): Promise<void> {
  const dir = join(PACKAGES_DIR, name);
  let pkg: Manifest;
  try {
    pkg = (await readJson(join(dir, "package.json"))) as unknown as Manifest;
  } catch (error) {
    findings.fail(`${name}: package.json unreadable: ${String(error).slice(0, 120)}`);
    return;
  }

  const rawExports = (pkg.exports ?? {}) as Record<
    string,
    string | { types?: string; default?: string }
  >;
  const published: Record<string, { types?: string; default?: string }> = {};
  for (const [subpath, target] of Object.entries(pkg.publishConfig?.exports ?? {})) {
    if (target === null || typeof target !== "object" || Array.isArray(target)) {
      findings.fail(`${name}: ${subpath} names no usable publish target`);
      continue;
    }
    published[subpath] = target;
  }

  // The subpaths are the same set, and each published target is the
  // `./src/...` → `./dist/...` mapping of its source target.
  const sourcePaths = Object.keys(rawExports).sort();
  const publishedPaths = Object.keys(published).sort();
  for (const subpath of publishedPaths) {
    if (!sourcePaths.includes(subpath)) {
      findings.fail(
        `${name}: ${subpath} is exported by publishConfig.exports and ` + `missing from exports`,
      );
    }
  }
  // Workspace-only doors (in exports, absent from publishConfig.exports) are
  // allowed: internal tooling resolves them from source, and the dist prune
  // keeps their files out of the tarball (the unreachable rule backstops).
  for (const subpath of publishedPaths) {
    if (!sourcePaths.includes(subpath)) continue;
    const source = rawExports[subpath];
    const target = published[subpath]!;
    const sourceFile = typeof source === "string" ? source : (source.default ?? source.types ?? "");
    const expectJs = sourceFile.endsWith(".d.ts")
      ? undefined
      : sourceFile.replace(/^\.\/src\//, "./dist/").replace(/\.tsx?$/, ".js");
    const expectDts = sourceFile.endsWith(".d.ts")
      ? sourceFile.replace(/^\.\/src\//, "./dist/")
      : sourceFile.replace(/^\.\/src\//, "./dist/").replace(/\.tsx?$/, ".d.ts");
    if (expectJs !== undefined && target.default !== undefined && target.default !== expectJs) {
      findings.fail(
        `${name}: ${subpath} publishes ${target.default}, want the dist ` +
          `mapping of ${sourceFile} (${expectJs})`,
      );
    }
    if (target.types !== undefined && target.types !== expectDts) {
      findings.fail(
        `${name}: ${subpath} publishes types ${target.types}, want the ` +
          `dist mapping of ${sourceFile} (${expectDts})`,
      );
    }
  }

  // Every subpath resolves.
  const dist = join(dir, "dist");
  const targets: string[] = [];
  for (const [subpath, target] of Object.entries(published)) {
    const files = Object.values(target).filter((file): file is string => typeof file === "string");
    if (files.length === 0) {
      findings.fail(`${name}: ${subpath} names no file`);
      continue;
    }
    for (const file of files) {
      const path = join(dir, file);
      if (!(await exists(path))) {
        findings.fail(`${name}: ${subpath} names ${file}, which is not there`);
        continue;
      }
      targets.push(file);
    }
  }

  // A house skill ships with its package: it is a product agents install, so
  // it must be in the npm package, and the manifest must say it is there.
  if (await exists(join(dir, "skill"))) {
    const files = pkg.files;
    if (!Array.isArray(files) || !files.includes("skill")) {
      findings.fail(`${name}: the package has a skill, and the manifest does not ` + `ship it`);
    }
    const skillMd = join(dir, "skill", "SKILL.md");
    if (!(await exists(skillMd))) {
      findings.fail(
        `${name}: the package has a skill, and the built package does not ` + `carry it`,
      );
    } else if (pkg.name === "@spinjs/dev") {
      const current = await readFile(skillMd, "utf8");
      const rendered = renderSkill(current);
      if (rendered !== current) {
        findings.fail(
          `${name}: skill/SKILL.md is not the rendered checklist — run ` +
            `bun run skill in packages/dev`,
        );
      }
      const authoringMd = join(dir, "skill", "references", "primitives.md");
      if (!(await exists(authoringMd))) {
        findings.fail(
          `${name}: skill/references/primitives.md is missing from the skill directory`,
        );
      } else {
        const currentAuthoring = await readFile(authoringMd, "utf8");
        const renderedAuthoring = renderAuthoringSkill(currentAuthoring);
        if (renderedAuthoring !== currentAuthoring) {
          findings.fail(
            `${name}: skill/references/primitives.md is stale — run bun run skill in packages/dev`,
          );
        }
      }
    }
  }

  // Nothing extra ships: every file in the dist is reachable from a
  // subpath. A declaration is reachable when the module beside it is — the
  // two are one file's worth of contract. The studio bundle is the one
  // exception: it ships as static files the dev server mounts, not as
  // modules a subpath imports, so it is expected rather than reachable.
  // Compiled examples are the second exception: the plugin addresses them
  // by path, so they ship reachable-by-path and registrable per file.
  const shipped = (await walk(dist)).filter(
    (file) =>
      !file.startsWith("studio/") &&
      !/\/examples\/[^/]+\.spin$/.test(file) &&
      !/\/examples\/[^/]+\.js$/.test(file),
  );
  const reachable = await reachableFiles(
    dist,
    targets.map((file) => file.replace(/^\.\/dist\//, "")),
  );
  for (const file of shipped) {
    if (!reachable.has(file)) {
      findings.fail(`${name}: ${file} is in the dist and nothing imports it`);
    }
  }

  // File texts read once, shared by the dangling-import and dependency checks.
  const texts = new Map<string, string>();
  for (const file of shipped) {
    if (!file.endsWith(".js") && !file.endsWith(".d.ts")) continue;
    texts.set(file, await readFile(join(dist, file), "utf8"));
  }

  // Nothing dangles: every relative import in the dist names a file that
  // is in the dist.
  for (const file of shipped) {
    if (!file.endsWith(".js") && !file.endsWith(".d.ts")) continue;
    const path = join(dist, file);
    for (const specifier of importSpecifiers(texts.get(file)!)) {
      if (!specifier.startsWith(".")) continue;
      const next = relative(dist, resolve(dirname(path), specifier));
      // An import that resolves outside the package (or into a workspace
      // node_modules store) passes an exists check on the build machine and
      // dangles for every consumer; escaping is its own failure.
      if (next.startsWith("..") || next.split("/").includes("node_modules")) {
        findings.fail(`${name}: ${file} imports ${specifier}, which escapes the package`);
        continue;
      }
      if (!(await exists(join(dist, next)))) {
        findings.fail(`${name}: ${file} imports ${specifier}, which is not in the dist`);
      }
    }
  }

  // The dependencies are the ones the dist imports — the JavaScript and the
  // declarations both, because a type-only import is a dependency too. An
  // `import("x")` type query in a declaration is not one the package chose:
  // it is tsc's serialization of a declared dependency's own types
  // (unplugin's `Plugin`), resolved transitively through that dependency.
  // In JavaScript the same syntax is a dynamic import — a real dependency.
  const TYPE_QUERY = /\bimport\s*\(\s*["'][^"']+["']\s*\)/g;
  const imports = new Set<string>();
  for (const file of shipped) {
    if (!file.endsWith(".js") && !file.endsWith(".d.ts")) continue;
    const raw = texts.get(file)!;
    const text = file.endsWith(".d.ts") ? raw.replace(TYPE_QUERY, "") : raw;
    for (const specifier of importSpecifiers(text)) {
      if (specifier.startsWith(".") || specifier.startsWith("node:")) continue;
      imports.add(specifier);
    }
  }
  const declared = new Set([
    ...Object.keys(pkg.dependencies ?? {}),
    ...Object.keys(pkg.peerDependencies ?? {}),
  ]);
  for (const specifier of imports) {
    // The package's own subpaths are self-references, not dependencies.
    if (specifier === pkg.name || specifier.startsWith(pkg.name + "/")) {
      continue;
    }
    const packageName = specifier.startsWith("@")
      ? specifier.split("/").slice(0, 2).join("/")
      : specifier.split("/")[0];
    if (!declared.has(packageName)) {
      findings.fail(`${name}: the dist imports ${specifier} and no dependency declares it`);
    }
  }
  // A peer is the consumer's to provide, and a types-only peer never
  // survives the bundle: the adapters name the host's types without
  // importing its runtime. The import-without-declaration check above
  // still fires for those, so no runtime dep can hide behind a peer.
  const peers = new Set(Object.keys(pkg.peerDependencies ?? {}));
  for (const dependency of declared) {
    if (peers.has(dependency)) continue;
    const used = [...imports].some(
      (specifier) => specifier === dependency || specifier.startsWith(dependency + "/"),
    );
    if (!used) {
      findings.fail(`${name}: ${dependency} is declared and the dist never imports it`);
    }
  }

  await checkVentBoundary(name, dist, texts, findings);
  await checkExampleRegistration(name, pkg, findings);
}

async function main(): Promise<void> {
  const names = await publishablePackages();
  if (names.length === 0) {
    throw new Error("no publishable packages found");
  }
  const findings = new Findings();
  for (const name of names) {
    await checkPackage(name, findings);
  }
  if (findings.problems.length > 0) {
    for (const problem of findings.problems) console.error(problem);
    throw new Error(
      `${findings.problems.length} problem(s) between the manifests and the ` + `built packages`,
    );
  }
  console.log(
    `the export maps agree — ${names.length} packages, every subpath ` +
      `resolves, nothing extra ships`,
  );
}

if (import.meta.main) {
  await main();
}
