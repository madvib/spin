import { createHash } from "node:crypto";
import { mkdir, readdir, readFile, realpath, writeFile } from "node:fs/promises";
import { basename, dirname, join, resolve } from "node:path";
import { PRIMITIVES_DIR, PRIMITIVES_FILENAME, PROJECT_DIR, STYLES_FILENAME } from "./facts.ts";

export interface PrimitiveRegistryEntry {
  readonly file: string;
  readonly version: string;
  readonly sourceHash: string;
}

export type PrimitiveRegistry = Record<string, PrimitiveRegistryEntry>;

export interface ParsedStylesEntry {
  readonly reset: boolean;
  readonly theme: boolean;
  readonly utilities: boolean;
  readonly primitivesBarrel: "tag" | "class" | null;
  readonly shippedTag: readonly string[];
  readonly shippedClass: readonly string[];
  readonly localImports: readonly string[];
  readonly unknownImports: readonly string[];
  readonly extraCss: string;
}

export interface ProjectPrimitiveStatus {
  readonly name: string;
  readonly origin: "shipped" | "copied" | "custom";
  readonly active: boolean;
  readonly mode: "tag" | "class";
  readonly file?: string;
  readonly version?: string;
  readonly modified: boolean;
  readonly updateAvailable: boolean;
}

export interface PrimitiveDiffResult {
  readonly name: string;
  readonly file: string | null;
  readonly currentCss: string | null;
  readonly upstreamCss: string;
  readonly modified: boolean;
  readonly updateAvailable: boolean;
  readonly diff: string;
}

export function hashPrimitiveCss(css: string): string {
  return `sha256:${createHash("sha256").update(css.replace(/\r\n/g, "\n")).digest("hex")}`;
}

export function defaultStylesCss(mode: "tag" | "class" = "tag"): string {
  const primitivesImport = mode === "class"
    ? '@import "@spinjs/dev/primitives/class.css";'
    : '@import "@spinjs/dev/primitives.css";';
  return [
    '@import "@spinjs/dev/reset.css";',
    '@import "@spinjs/dev/theme.css";',
    primitivesImport,
    '@import "@spinjs/dev/utilities.css";',
    "",
  ].join("\n");
}

function stripCssComments(css: string): string {
  return css.replace(/\/\*[\s\S]*?\*\//g, "");
}

const IMPORT_RE = /@import\s+(?:url\(\s*)?(?:"([^"]+)"|'([^']+)'|([^\s;)]+))\s*\)?[^;]*;/g;

export function parseStylesEntry(css: string): ParsedStylesEntry {
  const clean = stripCssComments(css);
  let reset = false;
  let theme = false;
  let utilities = false;
  let primitivesBarrel: "tag" | "class" | null = null;
  const shippedTag: string[] = [];
  const shippedClass: string[] = [];
  const localImports: string[] = [];
  const unknownImports: string[] = [];

  const leftover = clean.replace(IMPORT_RE, (_full, d?: string, s?: string, bare?: string) => {
    const spec = (d ?? s ?? bare ?? "").trim();
    if (spec === "@spinjs/dev/reset.css") {
      reset = true;
    } else if (spec === "@spinjs/dev/theme.css") {
      theme = true;
    } else if (spec === "@spinjs/dev/utilities.css") {
      utilities = true;
    } else if (spec === "@spinjs/dev/primitives.css") {
      primitivesBarrel = "tag";
    } else if (spec === "@spinjs/dev/primitives/class.css") {
      primitivesBarrel = "class";
    } else if (spec.startsWith("@spinjs/dev/primitives/class/") && spec.endsWith(".css")) {
      shippedClass.push(spec.slice("@spinjs/dev/primitives/class/".length, -".css".length));
    } else if (spec.startsWith("@spinjs/dev/primitives/") && spec.endsWith(".css")) {
      shippedTag.push(spec.slice("@spinjs/dev/primitives/".length, -".css".length));
    } else if (/^\.\/primitives\/[^/\\]+\.css$/.test(spec)) {
      localImports.push(spec);
    } else {
      unknownImports.push(spec);
    }
    return "";
  });

  return {
    reset,
    theme,
    utilities,
    primitivesBarrel,
    shippedTag,
    shippedClass,
    localImports,
    unknownImports,
    extraCss: leftover.trim(),
  };
}

export async function readPrimitiveSheet(dir: string, file: string): Promise<string> {
  const path = join(dir, file);
  const parent = await realpath(dirname(dir));
  const expected = join(parent, basename(dir), file);
  const actual = await realpath(path);
  if (actual !== expected) {
    throw new Error(
      `stylesheet must be stored in the primitive directory — move "${file}" there and import "./primitives/${file}"`,
    );
  }
  return readFile(actual, "utf8");
}

export async function readStylesEntry(
  root: string,
  explicitFile?: string,
  themesDir: string = PROJECT_DIR,
): Promise<{ path: string; css: string } | null> {
  const candidates: string[] = [];
  if (explicitFile !== undefined && explicitFile !== "") {
    candidates.push(resolve(root, explicitFile));
  }
  candidates.push(join(root, themesDir, STYLES_FILENAME));
  for (const path of candidates) {
    try {
      return { path, css: await readFile(path, "utf8") };
    } catch {
      continue;
    }
  }
  return null;
}

export async function readPrimitivesRegistry(
  root: string,
  themesDir: string = PROJECT_DIR,
): Promise<PrimitiveRegistry> {
  const path = join(root, themesDir, PRIMITIVES_FILENAME);
  try {
    const parsed = JSON.parse(await readFile(path, "utf8")) as unknown;
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) return {};
    const out: PrimitiveRegistry = {};
    for (const [key, val] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof val !== "object" || val === null || Array.isArray(val)) continue;
      const rec = val as Record<string, unknown>;
      if (
        typeof rec["file"] === "string" &&
        typeof rec["version"] === "string" &&
        typeof rec["sourceHash"] === "string"
      ) {
        out[key] = {
          file: rec["file"],
          version: rec["version"],
          sourceHash: rec["sourceHash"],
        };
      }
    }
    return out;
  } catch {
    return {};
  }
}

async function writePrimitivesRegistry(
  root: string,
  registry: PrimitiveRegistry,
  themesDir: string = PROJECT_DIR,
): Promise<void> {
  const dir = join(root, themesDir);
  await mkdir(dir, { recursive: true });
  const ordered = Object.fromEntries(
    Object.entries(registry).sort(([a], [b]) => a.localeCompare(b)),
  );
  await writeFile(
    join(dir, PRIMITIVES_FILENAME),
    `${JSON.stringify(ordered, null, 2)}\n`,
    "utf8",
  );
}

function resolveLocalImport(stylesDir: string, root: string, spec: string): string | null {
  const target = resolve(stylesDir, spec);
  const normalizedRoot = resolve(root);
  if (target !== normalizedRoot && !target.startsWith(`${normalizedRoot}/`)) return null;
  return target;
}

export async function readProjectPrimitiveFiles(
  root: string,
  themesDir: string = PROJECT_DIR,
): Promise<Array<{ name: string; file: string; css: string }>> {
  const out: Array<{ name: string; file: string; css: string }> = [];
  const seen = new Set<string>();
  const entry = await readStylesEntry(root, undefined, themesDir);

  if (entry !== null) {
    const parsed = parseStylesEntry(entry.css);
    const stylesDir = dirname(entry.path);
    for (const spec of parsed.localImports) {
      const target = resolveLocalImport(stylesDir, root, spec);
      if (target === null) continue;
      try {
        const css = await readPrimitiveSheet(dirname(target), basename(target));
        const rel = target.slice(resolve(root).length + 1).replace(/\\/g, "/");
        seen.add(rel);
        out.push({ name: basename(target, ".css"), file: rel, css });
      } catch {
        // Missing local import is reported by the bundler when compiling styles.css.
      }
    }
  }

  const primDir = join(root, themesDir, PRIMITIVES_DIR);
  const files = (await readdir(primDir).catch(() => [] as string[]))
    .filter((file) => file.endsWith(".css"))
    .sort();
  for (const file of files) {
    const rel = `${themesDir}/${PRIMITIVES_DIR}/${file}`.replace(/\\/g, "/");
    if (seen.has(rel)) continue;
    try {
      const css = await readPrimitiveSheet(primDir, file);
      out.push({ name: basename(file, ".css"), file: rel, css });
    } catch {
      // Unreadable file ignored here.
    }
  }

  return out.sort((a, b) => a.name.localeCompare(b.name));
}

export async function listProjectPrimitives(
  root: string,
  shipped: Readonly<Record<string, string>>,
  _version: string,
  themesDir: string = PROJECT_DIR,
): Promise<ProjectPrimitiveStatus[]> {
  const registry = await readPrimitivesRegistry(root, themesDir);
  const entry = await readStylesEntry(root, undefined, themesDir);
  const parsed = entry !== null ? parseStylesEntry(entry.css) : null;
  const projectFiles = await readProjectPrimitiveFiles(root, themesDir);
  const byFile = new Map(projectFiles.map((f) => [f.file, f]));
  const byName = new Map(projectFiles.map((f) => [f.name, f]));

  const importedLocalFiles = new Set<string>();
  if (entry !== null && parsed !== null) {
    const stylesDir = dirname(entry.path);
    for (const spec of parsed.localImports) {
      const target = resolveLocalImport(stylesDir, root, spec);
      if (target !== null) {
        importedLocalFiles.add(target.slice(resolve(root).length + 1).replace(/\\/g, "/"));
      }
    }
  }

  const out: ProjectPrimitiveStatus[] = [];
  const coveredCustomFiles = new Set<string>();

  for (const name of Object.keys(shipped).sort()) {
    const upstreamCss = shipped[name]!;
    const reg = registry[name];
    const localMatch = reg !== undefined ? byFile.get(reg.file) : byName.get(name);
    const isCopied = reg !== undefined || localMatch !== undefined;

    if (isCopied) {
      const file = reg?.file ?? localMatch?.file;
      if (file !== undefined) coveredCustomFiles.add(file);
      const active = parsed === null
        ? localMatch !== undefined
        : (file !== undefined && importedLocalFiles.has(file)) ||
          parsed.primitivesBarrel !== null ||
          parsed.shippedTag.includes(name) ||
          parsed.shippedClass.includes(name);
      const mode: "tag" | "class" =
        parsed?.primitivesBarrel === "class" || parsed?.shippedClass.includes(name)
          ? "class"
          : "tag";
      const currentHash = localMatch !== undefined ? hashPrimitiveCss(localMatch.css) : undefined;
      const upstreamHash = hashPrimitiveCss(upstreamCss);
      const modified = reg !== undefined && currentHash !== undefined
        ? currentHash !== reg.sourceHash
        : localMatch !== undefined && currentHash !== upstreamHash;
      const updateAvailable = reg !== undefined
        ? reg.sourceHash !== upstreamHash
        : localMatch !== undefined && currentHash !== upstreamHash;

      out.push({
        name,
        origin: "copied",
        active,
        mode,
        ...(file !== undefined ? { file } : {}),
        ...(reg !== undefined ? { version: reg.version } : {}),
        modified,
        updateAvailable,
      });
      continue;
    }

    const active = parsed === null
      ? true
      : parsed.primitivesBarrel !== null ||
        parsed.shippedTag.includes(name) ||
        parsed.shippedClass.includes(name);
    const mode: "tag" | "class" =
      parsed?.primitivesBarrel === "class" || parsed?.shippedClass.includes(name)
        ? "class"
        : "tag";

    out.push({
      name,
      origin: "shipped",
      active,
      mode,
      modified: false,
      updateAvailable: false,
    });
  }

  for (const fileInfo of projectFiles) {
    if (coveredCustomFiles.has(fileInfo.file)) continue;
    const active = parsed === null ? true : importedLocalFiles.has(fileInfo.file);
    out.push({
      name: fileInfo.name,
      origin: "custom",
      active,
      mode: "tag",
      file: fileInfo.file,
      modified: false,
      updateAvailable: false,
    });
  }

  return out;
}

export async function expandPrimitivesEntry(
  root: string,
  shippedNames: readonly string[],
  themesDir: string = PROJECT_DIR,
): Promise<{ path: string; expanded: boolean }> {
  const existing = await readStylesEntry(root, undefined, themesDir);
  const stylesPath = join(root, themesDir, STYLES_FILENAME);
  const source = existing?.css ?? defaultStylesCss();
  const parsed = parseStylesEntry(source);

  if (parsed.primitivesBarrel === null) {
    if (existing === null) {
      await mkdir(dirname(stylesPath), { recursive: true });
      await writeFile(stylesPath, source, "utf8");
    }
    return { path: stylesPath, expanded: false };
  }

  const prefix = parsed.primitivesBarrel === "class"
    ? "@spinjs/dev/primitives/class/"
    : "@spinjs/dev/primitives/";
  const barrelSpec = parsed.primitivesBarrel === "class"
    ? "@spinjs/dev/primitives/class.css"
    : "@spinjs/dev/primitives.css";

  const expandedLines = [...shippedNames]
    .sort()
    .map((name) => `@import "${prefix}${name}.css";`)
    .join("\n");

  const nextCss = source.replace(
    new RegExp(`@import\\s+(?:url\\(\\s*)?["']${barrelSpec.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}["']\\s*\\)?[^;]*;`),
    expandedLines,
  );
  await mkdir(dirname(stylesPath), { recursive: true });
  await writeFile(stylesPath, nextCss.endsWith("\n") ? nextCss : `${nextCss}\n`, "utf8");
  return { path: stylesPath, expanded: true };
}

export async function copyProjectPrimitive(
  root: string,
  name: string,
  shippedCss: string,
  shippedNames: readonly string[],
  version: string,
  options?: {
    readonly themesDir?: string;
    readonly toClassMode?: (css: string, root: string) => string;
  },
): Promise<{ file: string; stylesFile: string }> {
  const themesDir = options?.themesDir ?? PROJECT_DIR;
  const existing = await readStylesEntry(root, undefined, themesDir);
  const parsedBefore = existing !== null ? parseStylesEntry(existing.css) : null;
  const isClassMode =
    parsedBefore?.primitivesBarrel === "class" ||
    (parsedBefore?.shippedClass.includes(name) ?? false);

  await expandPrimitivesEntry(root, shippedNames, themesDir);
  const updatedEntry = (await readStylesEntry(root, undefined, themesDir))!;
  const stylesDir = dirname(updatedEntry.path);
  const relToRoot = `${themesDir}/${PRIMITIVES_DIR}/${name}.css`;
  const targetPath = join(root, relToRoot);
  const content = isClassMode && options?.toClassMode !== undefined
    ? options.toClassMode(shippedCss, name)
    : shippedCss;

  await mkdir(dirname(targetPath), { recursive: true });
  await writeFile(targetPath, content.endsWith("\n") ? content : `${content}\n`, "utf8");

  const localImportSpec = `./${PRIMITIVES_DIR}/${name}.css`;
  const shippedPattern = new RegExp(
    `@import\\s+(?:url\\(\\s*)?["']@spinjs/dev/primitives/(?:class/)?${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\.css["']\\s*\\)?[^;]*;`,
  );
  let nextStyles = updatedEntry.css;
  if (shippedPattern.test(nextStyles)) {
    nextStyles = nextStyles.replace(shippedPattern, `@import "${localImportSpec}";`);
  } else if (!nextStyles.includes(localImportSpec)) {
    const utilImport = '@import "@spinjs/dev/utilities.css";';
    if (nextStyles.includes(utilImport)) {
      nextStyles = nextStyles.replace(utilImport, `@import "${localImportSpec}";\n${utilImport}`);
    } else {
      nextStyles = `${nextStyles.trimEnd()}\n@import "${localImportSpec}";\n`;
    }
  }
  await mkdir(stylesDir, { recursive: true });
  await writeFile(updatedEntry.path, nextStyles.endsWith("\n") ? nextStyles : `${nextStyles}\n`, "utf8");

  const registry = await readPrimitivesRegistry(root, themesDir);
  registry[name] = {
    file: relToRoot,
    version,
    sourceHash: hashPrimitiveCss(content),
  };
  await writePrimitivesRegistry(root, registry, themesDir);

  return { file: relToRoot, stylesFile: `${themesDir}/${STYLES_FILENAME}` };
}

function buildLineDiff(before: string, after: string, labelA: string, labelB: string): string {
  const a = before.replace(/\r\n/g, "\n").split("\n");
  const b = after.replace(/\r\n/g, "\n").split("\n");
  const out: string[] = [`--- ${labelA}`, `+++ ${labelB}`];
  const max = Math.max(a.length, b.length);
  for (let i = 0; i < max; i++) {
    const la = a[i];
    const lb = b[i];
    if (la === lb) continue;
    if (la !== undefined) out.push(`- ${i + 1}: ${la}`);
    if (lb !== undefined) out.push(`+ ${i + 1}: ${lb}`);
  }
  return out.length === 2 ? "" : out.join("\n");
}

export async function diffProjectPrimitive(
  root: string,
  name: string,
  shippedCss: string,
  options?: {
    readonly themesDir?: string;
    readonly toClassMode?: (css: string, root: string) => string;
  },
): Promise<PrimitiveDiffResult> {
  const themesDir = options?.themesDir ?? PROJECT_DIR;
  const registry = await readPrimitivesRegistry(root, themesDir);
  const entry = await readStylesEntry(root, undefined, themesDir);
  const parsed = entry !== null ? parseStylesEntry(entry.css) : null;
  const isClassMode =
    parsed?.primitivesBarrel === "class" ||
    (parsed?.shippedClass.includes(name) ?? false);
  const upstreamCss = isClassMode && options?.toClassMode !== undefined
    ? options.toClassMode(shippedCss, name)
    : shippedCss;

  const reg = registry[name];
  const file = reg?.file ?? `${themesDir}/${PRIMITIVES_DIR}/${name}.css`;
  let currentCss: string | null = null;
  try {
    currentCss = await readFile(join(root, file), "utf8");
  } catch {
    return {
      name,
      file: null,
      currentCss: null,
      upstreamCss,
      modified: false,
      updateAvailable: false,
      diff: "",
    };
  }

  const currentHash = hashPrimitiveCss(currentCss);
  const upstreamHash = hashPrimitiveCss(upstreamCss);
  const modified = reg !== undefined ? currentHash !== reg.sourceHash : currentHash !== upstreamHash;
  const updateAvailable = reg !== undefined ? reg.sourceHash !== upstreamHash : currentHash !== upstreamHash;
  const diff = buildLineDiff(currentCss, upstreamCss, file, `@spinjs/dev/primitives/${name}.css`);

  return {
    name,
    file,
    currentCss,
    upstreamCss,
    modified,
    updateAvailable,
    diff,
  };
}

export async function updateProjectPrimitive(
  root: string,
  name: string,
  shippedCss: string,
  version: string,
  options?: {
    readonly themesDir?: string;
    readonly toClassMode?: (css: string, root: string) => string;
  },
): Promise<{ file: string; version: string }> {
  const themesDir = options?.themesDir ?? PROJECT_DIR;
  const registry = await readPrimitivesRegistry(root, themesDir);
  const entry = await readStylesEntry(root, undefined, themesDir);
  const parsed = entry !== null ? parseStylesEntry(entry.css) : null;
  const isClassMode =
    parsed?.primitivesBarrel === "class" ||
    (parsed?.shippedClass.includes(name) ?? false);
  const upstreamCss = isClassMode && options?.toClassMode !== undefined
    ? options.toClassMode(shippedCss, name)
    : shippedCss;

  const file = registry[name]?.file ?? `${themesDir}/${PRIMITIVES_DIR}/${name}.css`;
  const targetPath = join(root, file);
  await mkdir(dirname(targetPath), { recursive: true });
  await writeFile(targetPath, upstreamCss.endsWith("\n") ? upstreamCss : `${upstreamCss}\n`, "utf8");

  registry[name] = {
    file,
    version,
    sourceHash: hashPrimitiveCss(upstreamCss),
  };
  await writePrimitivesRegistry(root, registry, themesDir);
  return { file, version };
}
