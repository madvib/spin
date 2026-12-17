/**
 * Project agent skill authoring: copying the general `spin` skill and
 * generating `<brand>-brand/SKILL.md` from the project's live brand files.
 */

import { access, mkdir, readFile, readdir, rename, rm, stat, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import { basename, dirname, isAbsolute, join, normalize, relative, resolve } from "node:path";
import { COMPONENTS_DIR, PROJECT_DIR } from "./facts.ts";
import {
  designSystemPrefixes,
  isExternalIntegrationRoot,
  loadSpinIntegration,
} from "./integration.ts";
import { projectComponentFiles } from "./components.ts";
import {
  aliasTarget,
  expandExtends,
  indexTree,
  isAliasValue,
  lookupNode,
  parseTokens,
  resolveAliases,
} from "@spinjs/theme";
import type { ThemeDocument, TokenIndex, TokenNode, TokenTree } from "@spinjs/theme";

export const KNOWN_SKILL_DIRS = [
  ".agents/skills",
  ".claude/skills",
  ".cursor/skills",
] as const;

const SKILL_FILENAME = "SKILL.md";
const REFERENCES_DIR = "references";
const MAX_ALIAS_DEPTH = 10;

const SKILL_OWNER = "spin";
const SKILL_SOURCE = "@spinjs/dev";
const SKILL_MANIFEST_SCHEMA = 1;
const BRAND_SKILL_MARKER = "description: Project-specific Spin brand facts for ";

export const SKILL_MANIFEST_FILENAME = ".spin-skill.json";

export type SkillInstallState =
  | "missing"
  | "current"
  | "update-available"
  | "modified"
  | "unrecognized"
  | "newer";

export type SkillFileState = "current" | "outdated" | "modified" | "missing" | "obsolete";

export interface SkillFileStatus {
  readonly path: string;
  readonly state: SkillFileState;
}

export interface ManagedSkillManifest {
  readonly schema: 1;
  readonly owner: "spin";
  readonly name: "spin";
  readonly source: "@spinjs/dev";
  readonly version: string;
  readonly inputs: {
    readonly prefix: string | null;
    readonly brand: string | null;
    readonly brandDir: string | null;
  };
  readonly files: Readonly<Record<string, string>>;
}

export interface SkillStatusEntry {
  readonly dir: string;
  readonly general: boolean;
  readonly brandSkill: string | null;
  readonly state: SkillInstallState;
  readonly source: string;
  readonly installedSource: string | null;
  readonly installedVersion: string | null;
  readonly availableVersion: string;
  readonly prefix: string | null;
  readonly brand: string | null;
  readonly brandDir: string | null;
  readonly installedPrefix: string | null;
  readonly installedBrand: string | null;
  readonly installedBrandDir: string | null;
  readonly files: SkillFileStatus[];
  readonly nextStep: string | null;
}

interface SkillInputs {
  readonly prefix?: string;
  readonly brand?: string;
  readonly brandDir?: string;
}

interface ShippedSkill {
  readonly source: string;
  readonly version: string;
  readonly template: string;
  readonly references: readonly { readonly name: string; readonly content: string }[];
}

interface DesiredGeneralSkill {
  readonly entries: readonly { readonly path: string; readonly content: string }[];
  readonly manifest: ManagedSkillManifest;
  readonly manifestText: string;
}

interface ManagedInspection {
  readonly entry: SkillStatusEntry;
  readonly manifest: ManagedSkillManifest | null;
  readonly obsolete: readonly string[];
}

function posix(path: string): string {
  return path.replace(/\\/g, "/");
}

function hashContent(content: string): string {
  return createHash("sha256").update(content, "utf8").digest("hex");
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function compareVersions(a: string, b: string): number {
  const parse = (value: string): { core: number[]; pre: (number | string)[] | null } => {
    if (!/^\d+(?:\.\d+){0,2}(?:-[0-9A-Za-z.-]+)?$/.test(value)) return { core: [], pre: null };
    const dash = value.indexOf("-");
    return {
      core: (dash === -1 ? value : value.slice(0, dash)).split(".").map(Number),
      pre:
        dash === -1
          ? null
          : value.slice(dash + 1).split(".").map((id) => (/^\d+$/.test(id) ? Number(id) : id)),
    };
  };
  const pa = parse(a);
  const pb = parse(b);
  if (pa.core.length === 0 || pb.core.length === 0) return a === b ? 0 : a < b ? -1 : 1;
  for (let i = 0; i < 3; i += 1) {
    const diff = (pa.core[i] ?? 0) - (pb.core[i] ?? 0);
    if (diff !== 0) return diff < 0 ? -1 : 1;
  }
  if (pa.pre === null && pb.pre === null) return 0;
  if (pa.pre === null) return 1;
  if (pb.pre === null) return -1;
  const length = Math.max(pa.pre.length, pb.pre.length);
  for (let i = 0; i < length; i += 1) {
    const x = pa.pre[i];
    const y = pb.pre[i];
    if (x === undefined) return -1;
    if (y === undefined) return 1;
    if (typeof x === "number" && typeof y === "number") {
      if (x !== y) return x < y ? -1 : 1;
    } else if (typeof x === "number") {
      return -1;
    } else if (typeof y === "number") {
      return 1;
    } else if (x !== y) {
      return x < y ? -1 : 1;
    }
  }
  return 0;
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

async function isDirectory(path: string): Promise<boolean> {
  try {
    return (await stat(path)).isDirectory();
  } catch {
    return false;
  }
}

async function fileExists(path: string): Promise<boolean> {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

/** Read and parse a JSON file, or undefined when missing or unparseable. */
async function readJsonFile(path: string): Promise<unknown> {
  try {
    return JSON.parse(await readFile(path, "utf8")) as unknown;
  } catch {
    return undefined;
  }
}

/**
 * Write via a sibling temp file + rename, so a failure mid-write never
 * leaves a truncated SKILL.md; the temp file is removed on error.
 */
let tempCounter = 0;
async function writeFileAtomic(path: string, content: string): Promise<void> {
  const temp = `${path}.tmp-${process.pid}-${tempCounter++}`;
  try {
    await writeFile(temp, content, "utf8");
    await rename(temp, path);
  } catch (error) {
    await rm(temp, { force: true }).catch(() => {});
    throw error;
  }
}

function projectSkillText(brandDir: string | undefined, template: string): string {
  if (brandDir === undefined) return template;
  return template.replace(
    "## Start with the project",
    `## Start with the project\n\nThe project's brand lives in \`${brandDir}/\`.`,
  );
}

export async function resolveSkillDir(
  root: string,
  skillDir: string,
): Promise<{ path: string; relative: string } | { error: string }> {
  const trimmed = skillDir.trim();
  if (trimmed === "") {
    return { error: "skill directory must not be empty" };
  }
  if (isAbsolute(trimmed)) {
    return { error: `skill directory must be relative to the project root: ${trimmed}` };
  }
  const normalized = posix(normalize(trimmed));
  if (normalized === ".." || normalized.startsWith("../")) {
    return { error: `skill directory escapes the project root: ${trimmed}` };
  }
  const absRoot = resolve(root);
  const absTarget = resolve(absRoot, normalized);
  const rel = relative(absRoot, absTarget);
  if (rel === "" || rel.startsWith("..")) {
    return { error: `skill directory escapes the project root: ${trimmed}` };
  }
  return { path: absTarget, relative: posix(rel) };
}

/** A token value compressed to one card entry: raw strings, JSON otherwise. */
function formatSpentValue(value: unknown): string {
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  return JSON.stringify(value) ?? "?";
}

/**
 * An alias chased to its concrete value for display; a dangling reference
 * reads back as written.
 */
function chaseAlias(index: TokenIndex, value: unknown): unknown {
  let current = value;
  for (let depth = 0; depth < MAX_ALIAS_DEPTH; depth++) {
    if (!isAliasValue(current)) return current;
    const target = aliasTarget(current);
    const node = target === null ? null : lookupNode(index, target);
    if (node === null || node.kind !== "token") return current;
    current = node.value;
  }
  return current;
}

/**
 * The brand's spendable values, one line per token group. Unresolvable
 * documents yield no card rather than a failing install.
 */
function spentValues(tokensDoc: unknown): string[] {
  let tree: TokenTree;
  let index: TokenIndex;
  try {
    const parsed = parseTokens(expandExtends(tokensDoc as ThemeDocument));
    if (!parsed.ok) return [];
    tree = resolveAliases(parsed.tree).tree;
    index = indexTree(tree);
  } catch {
    return [];
  }
  const lines: string[] = [];
  for (const node of tree) {
    if (node.kind !== "group") continue;
    const leaves: string[] = [];
    const walk = (current: TokenNode, prefix: string): void => {
      if (current.kind === "token") {
        const base = formatSpentValue(chaseAlias(index, current.value));
        const dark = current.modes?.dark;
        const darkValue = dark === undefined ? undefined : formatSpentValue(chaseAlias(index, dark));
        leaves.push(
          darkValue === undefined || darkValue === base
            ? `${prefix}(${base})`
            : `${prefix}(${base}/${darkValue})`,
        );
        return;
      }
      for (const child of current.children) {
        walk(child, `${prefix}.${child.name}`);
      }
    };
    for (const child of node.children) walk(child, child.name);
    if (leaves.length === 0) continue;
    const title = node.name.charAt(0).toUpperCase() + node.name.slice(1);
    lines.push(`- **${title}:** ${leaves.join(", ")}`);
  }
  return lines;
}

async function declaredProjectFacts(root: string): Promise<{
  brand?: string;
  componentsDir?: string;
  importPrefix?: string;
}> {
  try {
    const { integration } = await loadSpinIntegration(root);
    const [importPrefix] = designSystemPrefixes(integration);
    return {
      ...(importPrefix === undefined ? {} : { importPrefix }),
      ...(integration.brand === undefined ? {} : { brand: integration.brand }),
      ...(integration.componentsDir === undefined ? {} : { componentsDir: integration.componentsDir }),
    };
  } catch {
    // A broken integration leaves the general skill to directory discovery.
    return {};
  }
}

/** The facts a brand skill renders from, whether read from disk or planned. */
export interface BrandSkillPlanFacts {
  readonly brand: string;
  /** Brand directory, relative to the project root or absolute. */
  readonly brandDir: string;
  readonly language?: string;
  readonly modes?: readonly string[];
  readonly collection?: string;
  readonly stroke?: string;
  readonly tokensDoc: unknown;
  readonly componentNames?: readonly string[];
  readonly componentsDir?: string;
}

/** Render `<brand>-brand/SKILL.md` from facts without reading or writing the project. */
export function renderBrandSkillText(
  root: string,
  facts: BrandSkillPlanFacts,
): { brand: string; text: string } {
  const { brand, brandDir } = facts;
  const dir = isAbsolute(brandDir) ? brandDir : join(root, brandDir);
  const componentsDir = facts.componentsDir ?? COMPONENTS_DIR;
  const componentsPath = isAbsolute(componentsDir) ? componentsDir : join(root, componentsDir);
  const relDir = posix(relative(root, componentsPath));
  const lines = [
    `---`,
    `name: ${brand}-brand`,
    `description: Project-specific Spin brand facts for ${brand}.`,
    `---`,
    ``,
    `# ${brand} theme`,
    ``,
    `- **Brand directory:** \`${posix(relative(root, dir))}/\``,
    `- **Design language:** ${facts.language ? `\`${facts.language}\`` : "not declared in brand files"}`,
    `- **Modes:** ${facts.modes && facts.modes.length > 0 ? facts.modes.join(", ") : "not declared in brand files"}`,
    `- **Icons:** ${facts.collection ? `\`${facts.collection}\`${facts.stroke ? ` (${facts.stroke})` : ""}` : "not declared in brand files"}`,
    ``,
    `These facts are a snapshot of project files. Read the current integration and theme before making changes; regenerate this skill when the project changes.`,
  ];

  const values = spentValues(facts.tokensDoc);
  if (values.length > 0) {
    lines.push(``, `## Theme values`, ``, ...values);
  }

  const componentNames = [...(facts.componentNames ?? [])];
  if (componentNames.length > 0) {
    lines.push(``, `## Project Components (\`${relDir}/\`)`, ``);
    for (const name of componentNames) {
      lines.push(`- \`${name}\``);
    }
  }

  lines.push(``);
  return { brand, text: lines.join("\n") };
}

export async function renderBrandSkill(
  root: string,
  brandDir?: string,
): Promise<{ brand: string; text: string } | null> {
  const facts = await declaredProjectFacts(root);
  const resolvedBrandDir = brandDir ?? (facts.brand ? `${PROJECT_DIR}/${facts.brand}` : undefined);
  const brand = brandDir
    ? basename(brandDir)
    : (facts.brand ?? (resolvedBrandDir ? basename(resolvedBrandDir) : undefined));
  if (brand === undefined) return null;

  const dir = resolvedBrandDir
    ? isAbsolute(resolvedBrandDir)
      ? resolvedBrandDir
      : join(root, resolvedBrandDir)
    : join(root, PROJECT_DIR, brand);
  let language: string | undefined;
  let modes: string[] | undefined;
  let collection: string | undefined;
  let stroke: string | undefined;

  // brand.json is optional when tokens.json sits alone.
  const brandDoc = (await readJsonFile(join(dir, "brand.json"))) as
    | { icons?: { collection?: string; stroke?: string } }
    | undefined;
  if (typeof brandDoc?.icons?.collection === "string") collection = brandDoc.icons.collection;
  if (typeof brandDoc?.icons?.stroke === "string") stroke = brandDoc.icons.stroke;

  const tokensDoc = await readJsonFile(join(dir, "tokens.json"));
  if (tokensDoc === undefined) return null;
  const doc = tokensDoc as { $extends?: unknown; modes?: unknown };
  if (typeof doc.$extends === "string") language = doc.$extends;
  if (Array.isArray(doc.modes)) {
    const validModes = doc.modes.filter((m): m is string => typeof m === "string");
    if (validModes.length > 0) modes = validModes;
  }

  const componentsDir = facts.componentsDir ?? COMPONENTS_DIR;
  const componentsPath = isAbsolute(componentsDir) ? componentsDir : join(root, componentsDir);
  const componentNames = (await projectComponentFiles(root, componentsDir))
    .map((file) => posix(relative(componentsPath, join(root, file))).replace(/\.spin$/, ""));

  return renderBrandSkillText(root, {
    brand,
    brandDir: posix(relative(root, dir)),
    ...(language === undefined ? {} : { language }),
    ...(modes === undefined ? {} : { modes }),
    ...(collection === undefined ? {} : { collection }),
    ...(stroke === undefined ? {} : { stroke }),
    tokensDoc,
    componentNames,
    ...(facts.componentsDir === undefined ? {} : { componentsDir: facts.componentsDir }),
  });
}

interface ManifestRead {
  readonly present: boolean;
  readonly manifest: ManagedSkillManifest | null;
}

function parseManifest(value: unknown): ManagedSkillManifest | null {
  if (!isPlainRecord(value)) return null;
  if (
    value["schema"] !== SKILL_MANIFEST_SCHEMA ||
    value["owner"] !== SKILL_OWNER ||
    value["name"] !== SKILL_OWNER ||
    value["source"] !== SKILL_SOURCE ||
    typeof value["version"] !== "string"
  ) {
    return null;
  }
  const inputs = value["inputs"];
  const files = value["files"];
  if (!isPlainRecord(inputs) || !isPlainRecord(files)) return null;
  for (const field of ["prefix", "brand", "brandDir"] as const) {
    const entry = inputs[field];
    if (entry !== null && typeof entry !== "string") return null;
  }
  for (const [path, digest] of Object.entries(files)) {
    if (path === "" || path.startsWith("/") || path.split("/").includes("..")) return null;
    if (typeof digest !== "string" || digest === "") return null;
  }
  return value as unknown as ManagedSkillManifest;
}

async function readManifest(path: string): Promise<ManifestRead> {
  let text: string;
  try {
    text = await readFile(path, "utf8");
  } catch {
    return { present: false, manifest: null };
  }
  try {
    return { present: true, manifest: parseManifest(JSON.parse(text) as unknown) };
  } catch {
    return { present: true, manifest: null };
  }
}

async function projectInstalledPackage(root: string): Promise<string | undefined> {
  let current = resolve(root);
  for (;;) {
    const candidate = join(current, "node_modules", "@spinjs", "dev", "package.json");
    if (await fileExists(candidate)) return candidate;
    const parent = dirname(current);
    if (parent === current) return undefined;
    current = parent;
  }
}

async function resolveShippedSkill(root: string): Promise<ShippedSkill> {
  let packageJsonPath = await projectInstalledPackage(root);
  if (packageJsonPath === undefined) {
    try {
      packageJsonPath = createRequire(import.meta.url).resolve("@spinjs/dev/package.json");
    } catch {
      packageJsonPath = undefined;
    }
  }
  if (packageJsonPath === undefined) {
    throw new Error("Cannot locate the installed @spinjs/dev package.");
  }
  const packageRoot = dirname(packageJsonPath);
  const manifest = JSON.parse(await readFile(packageJsonPath, "utf8")) as unknown;
  const version =
    isPlainRecord(manifest) && typeof manifest["version"] === "string"
      ? manifest["version"]
      : "0.0.0";
  const source = join(packageRoot, "skill");
  const template = await readFile(join(source, SKILL_FILENAME), "utf8");
  const names = (
    await readdir(join(source, REFERENCES_DIR), { withFileTypes: true }).catch(() => [])
  )
    .filter((entry) => entry.isFile())
    .map((entry) => entry.name)
    .sort();
  const references = await Promise.all(
    names.map(async (name) => ({
      name,
      content: await readFile(join(source, REFERENCES_DIR, name), "utf8"),
    })),
  );
  return { source: SKILL_SOURCE, version, template, references };
}

async function resolveSkillInputs(root: string, explicit: SkillInputs): Promise<SkillInputs> {
  let prefix = explicit.prefix;
  let brand = explicit.brand;
  let brandDir = explicit.brandDir;
  if (brand === undefined && brandDir !== undefined) brand = basename(brandDir);
  if (prefix !== undefined && brand !== undefined && brandDir !== undefined) {
    return { prefix, brand, brandDir };
  }
  let integration;
  try {
    integration = (await loadSpinIntegration(root)).integration;
  } catch {
    return {
      ...(prefix === undefined ? {} : { prefix }),
      ...(brand === undefined ? {} : { brand }),
      ...(brandDir === undefined ? {} : { brandDir }),
    };
  }
  const themeNames = Object.keys(integration.themes);
  const external = isExternalIntegrationRoot(root, integration);
  if (brand === undefined) {
    brand = integration.brand ?? (themeNames.length === 1 ? themeNames[0] : undefined);
  }
  if (prefix === undefined) {
    if (integration.specifierPrefix !== undefined) prefix = integration.specifierPrefix;
    else if (integration.brand !== undefined) prefix = `${integration.brand}-ui`;
    else if (themeNames.length === 1) prefix = `${themeNames[0]}-ui`;
  }
  if (brandDir === undefined && brand !== undefined && !external) {
    const dsRoot =
      integration.dsRoot === undefined
        ? join(root, PROJECT_DIR)
        : isAbsolute(integration.dsRoot)
          ? integration.dsRoot
          : resolve(root, integration.dsRoot);
    for (const candidate of [join(dsRoot, brand), join(root, PROJECT_DIR, brand)]) {
      if (!(await isDirectory(candidate))) continue;
      const rel = posix(relative(root, candidate));
      if (rel !== "" && !rel.startsWith("..") && !isAbsolute(rel)) {
        brandDir = rel;
        break;
      }
    }
  }
  return {
    ...(prefix === undefined ? {} : { prefix }),
    ...(brand === undefined ? {} : { brand }),
    ...(brandDir === undefined ? {} : { brandDir }),
  };
}

function renderGeneralSkill(shipped: ShippedSkill, inputs: SkillInputs): DesiredGeneralSkill {
  const substitute = (text: string): string => {
    let out = projectSkillText(inputs.brandDir, text);
    if (inputs.prefix !== undefined) out = out.replaceAll("<brand>-ui/", `${inputs.prefix}/`);
    if (inputs.brand !== undefined)
      out = out.replaceAll("<brand>-brand/", `${inputs.brand}-brand/`);
    return out;
  };
  const entries = [
    { path: SKILL_FILENAME, content: substitute(shipped.template) },
    ...shipped.references.map((entry) => ({
      path: `${REFERENCES_DIR}/${entry.name}`,
      content: substitute(entry.content),
    })),
  ];
  const files: Record<string, string> = {};
  for (const entry of [...entries].sort((a, b) => (a.path < b.path ? -1 : 1))) {
    files[entry.path] = hashContent(entry.content);
  }
  const manifest: ManagedSkillManifest = {
    schema: SKILL_MANIFEST_SCHEMA,
    owner: SKILL_OWNER,
    name: SKILL_OWNER,
    source: SKILL_SOURCE,
    version: shipped.version,
    inputs: {
      prefix: inputs.prefix ?? null,
      brand: inputs.brand ?? null,
      brandDir: inputs.brandDir ?? null,
    },
    files,
  };
  return {
    entries,
    manifest,
    manifestText: `${JSON.stringify(manifest, null, 2)}\n`,
  };
}

async function detectBrandSkill(basePath: string): Promise<string | null> {
  const entries = await readdir(basePath, { withFileTypes: true }).catch(() => []);
  for (const entry of entries.sort((a, b) => (a.name < b.name ? -1 : 1))) {
    if (!entry.isDirectory() || !entry.name.endsWith("-brand")) continue;
    try {
      const text = await readFile(join(basePath, entry.name, SKILL_FILENAME), "utf8");
      if (text.includes(BRAND_SKILL_MARKER)) return entry.name;
    } catch {
      // A directory without a readable skill is not a generated brand skill.
    }
  }
  return null;
}

function skillNextStep(dir: string, state: SkillInstallState): string | null {
  const install = `spin skill install --skill-dir ${dir}`;
  switch (state) {
    case "current":
      return null;
    case "missing":
      return `Run \`${install}\` to install it.`;
    case "update-available":
      return `Run \`${install}\` to refresh it.`;
    case "modified":
      return `Review those files, then restore or remove ${dir}/spin and run \`${install}\`.`;
    case "unrecognized":
      return `Inspect ${dir}/spin, then move or remove it and run \`${install}\`.`;
    case "newer":
      return `Keep the newer copy, or remove ${dir}/spin before running \`${install}\`.`;
  }
}

export function skillRefusalMessage(entry: SkillStatusEntry): string {
  const where = `${entry.dir}/spin`;
  const next = entry.nextStep === null ? "" : ` ${entry.nextStep}`;
  if (entry.state === "modified") {
    const changed = entry.files
      .filter((file) => file.state === "modified" || file.state === "missing")
      .map((file) => file.path);
    return `Spin skill in ${where} has local changes (${changed.join(", ") || "modified files"}); refusing to overwrite it.${next}`;
  }
  if (entry.state === "unrecognized") {
    return `Spin skill in ${where} has no recognized Spin ownership metadata; refusing to overwrite it.${next}`;
  }
  if (entry.state === "newer") {
    return `Spin skill in ${where} is installed at ${entry.installedVersion}, newer than available ${entry.availableVersion}; refusing to downgrade it.${next}`;
  }
  return `Spin skill in ${where} cannot be refreshed (${entry.state}).${next}`;
}

async function inspectManagedSkill(
  root: string,
  dirRelative: string,
  desired: DesiredGeneralSkill,
  shipped: ShippedSkill,
  inputs: SkillInputs,
): Promise<ManagedInspection> {
  const basePath = join(root, dirRelative);
  const skillPath = join(basePath, "spin");
  const general = await fileExists(join(skillPath, SKILL_FILENAME));
  const brandSkill = await detectBrandSkill(basePath);
  const common = {
    dir: dirRelative,
    general,
    brandSkill,
    source: shipped.source,
    availableVersion: shipped.version,
    prefix: inputs.prefix ?? null,
    brand: inputs.brand ?? null,
    brandDir: inputs.brandDir ?? null,
  };
  const desiredHashes = desired.manifest.files;
  const manifestRead = await readManifest(join(skillPath, SKILL_MANIFEST_FILENAME));
  if (manifestRead.manifest === null) {
    const existing = new Map<string, boolean>();
    for (const path of Object.keys(desiredHashes).sort()) {
      existing.set(path, await fileExists(join(skillPath, path)));
    }
    const unrecognized = manifestRead.present || [...existing.values()].some(Boolean);
    if (!unrecognized) {
      const files = [...existing.keys()].map((path) => ({ path, state: "missing" as const }));
      return {
        entry: {
          ...common,
          state: "missing",
          installedSource: null,
          installedVersion: null,
          installedPrefix: null,
          installedBrand: null,
          installedBrandDir: null,
          files,
          nextStep: skillNextStep(dirRelative, "missing"),
        },
        manifest: null,
        obsolete: [],
      };
    }
    const files = [...existing.entries()].map(([path, exists]) => ({
      path,
      state: exists ? ("modified" as const) : ("missing" as const),
    }));
    return {
      entry: {
        ...common,
        state: "unrecognized",
        installedSource: null,
        installedVersion: null,
        installedPrefix: null,
        installedBrand: null,
        installedBrandDir: null,
        files,
        nextStep: skillNextStep(dirRelative, "unrecognized"),
      },
      manifest: null,
      obsolete: [],
    };
  }
  const manifest = manifestRead.manifest;
  const paths = [
    ...new Set([...Object.keys(desiredHashes), ...Object.keys(manifest.files)]),
  ].sort();
  let modified = false;
  let changed = false;
  const files: SkillFileStatus[] = [];
  for (const path of paths) {
    let installedHash: string | null = null;
    try {
      installedHash = hashContent(await readFile(join(skillPath, path), "utf8"));
    } catch {
      installedHash = null;
    }
    const manifestHash = Object.hasOwn(manifest.files, path) ? manifest.files[path] : undefined;
    const desiredHash = Object.hasOwn(desiredHashes, path) ? desiredHashes[path] : undefined;
    if (manifestHash !== undefined && installedHash === null) modified = true;
    else if (manifestHash !== undefined && installedHash !== manifestHash) modified = true;
    else if (
      manifestHash === undefined &&
      desiredHash !== undefined &&
      installedHash !== null &&
      installedHash !== desiredHash
    ) {
      modified = true;
    }
    if (manifestHash !== desiredHash) changed = true;
    let state: SkillFileState;
    if (manifestHash !== undefined && installedHash === null) state = "missing";
    else if (manifestHash !== undefined && installedHash !== manifestHash) state = "modified";
    else if (
      manifestHash === undefined &&
      desiredHash !== undefined &&
      installedHash !== null &&
      installedHash !== desiredHash
    ) {
      state = "modified";
    } else if (installedHash === null) {
      state = "missing";
      changed = true;
    } else if (desiredHash === undefined) {
      state = "obsolete";
      changed = true;
    } else if (installedHash === desiredHash) {
      state = "current";
    } else {
      state = "outdated";
      changed = true;
    }
    files.push({ path, state });
  }
  const inputsMatch =
    manifest.inputs.prefix === (inputs.prefix ?? null) &&
    manifest.inputs.brand === (inputs.brand ?? null) &&
    manifest.inputs.brandDir === (inputs.brandDir ?? null);
  const versionDiff = manifest.version !== shipped.version;
  const newer = compareVersions(manifest.version, shipped.version) > 0;
  const state: SkillInstallState = modified
    ? "modified"
    : newer
      ? "newer"
      : !changed && !versionDiff && inputsMatch
        ? "current"
        : "update-available";
  const obsolete = paths.filter(
    (path) => !Object.hasOwn(desiredHashes, path) && Object.hasOwn(manifest.files, path),
  );
  return {
    entry: {
      ...common,
      state,
      installedSource: manifest.source,
      installedVersion: manifest.version,
      installedPrefix: manifest.inputs.prefix,
      installedBrand: manifest.inputs.brand,
      installedBrandDir: manifest.inputs.brandDir,
      files,
      nextStep: skillNextStep(dirRelative, state),
    },
    manifest,
    obsolete,
  };
}

/** A rendered skill file, ready to show in a plan or write on apply. */
export interface PlannedSkillFile {
  readonly file: string;
  readonly relative: string;
  readonly content: string;
}

/** Render the project skill files without writing them. */
export async function planProjectSkills(options: {
  root: string;
  skillDir: string;
  general?: boolean;
  brandSkill?: boolean;
  brandDir?: string;
  brand?: string;
  prefix?: string;
  brandFacts?: BrandSkillPlanFacts;
  brandSkillContent?: { readonly brand: string; readonly text: string } | null;
}): Promise<{ files: PlannedSkillFile[]; written: string[]; error: string | null }> {
  const resolved = await resolveSkillDir(options.root, options.skillDir);
  if ("error" in resolved) {
    return { files: [], written: [], error: resolved.error };
  }
  let shipped: ShippedSkill;
  try {
    shipped = await resolveShippedSkill(options.root);
  } catch (error) {
    return { files: [], written: [], error: errorMessage(error) };
  }
  const files: PlannedSkillFile[] = [];

  if (options.general !== false) {
    const inputs = await resolveSkillInputs(options.root, {
      ...(options.brandDir === undefined ? {} : { brandDir: options.brandDir }),
      ...(options.brand === undefined ? {} : { brand: options.brand }),
      ...(options.prefix === undefined ? {} : { prefix: options.prefix }),
    });
    const desired = renderGeneralSkill(shipped, inputs);
    const dir = join(resolved.relative, "spin");
    for (const entry of desired.entries) {
      files.push({
        file: join(resolved.path, "spin", entry.path),
        relative: `${dir}/${entry.path}`,
        content: entry.content,
      });
    }
    files.push({
      file: join(resolved.path, "spin", SKILL_MANIFEST_FILENAME),
      relative: `${dir}/${SKILL_MANIFEST_FILENAME}`,
      content: desired.manifestText,
    });
  }

  if (options.brandSkill === true) {
    const rendered =
      options.brandSkillContent !== undefined
        ? options.brandSkillContent
        : options.brandFacts !== undefined
          ? renderBrandSkillText(options.root, options.brandFacts)
          : null;
    if (rendered !== null) {
      const dir = join(resolved.relative, `${rendered.brand}-brand`);
      files.push({
        file: join(resolved.path, `${rendered.brand}-brand`, SKILL_FILENAME),
        relative: `${dir}/${SKILL_FILENAME}`,
        content: rendered.text,
      });
    }
  }

  return { files, written: files.map((entry) => entry.relative), error: null };
}

export async function installProjectSkills(options: {
  root: string;
  skillDir: string;
  general?: boolean;
  brandSkill?: boolean;
  brandDir?: string;
  prefix?: string;
  brand?: string;
}): Promise<{ written: string[]; error: string | null }> {
  const resolved = await resolveSkillDir(options.root, options.skillDir);
  if ("error" in resolved) return { written: [], error: resolved.error };
  let shipped: ShippedSkill;
  try {
    shipped = await resolveShippedSkill(options.root);
  } catch (error) {
    return { written: [], error: errorMessage(error) };
  }
  const written: string[] = [];
  if (options.general !== false) {
    const inputs = await resolveSkillInputs(options.root, {
      ...(options.brandDir === undefined ? {} : { brandDir: options.brandDir }),
      ...(options.brand === undefined ? {} : { brand: options.brand }),
      ...(options.prefix === undefined ? {} : { prefix: options.prefix }),
    });
    const desired = renderGeneralSkill(shipped, inputs);
    const dirRelative = resolved.relative;
    const before = await inspectManagedSkill(options.root, dirRelative, desired, shipped, inputs);
    if (
      before.entry.state === "modified" ||
      before.entry.state === "unrecognized" ||
      before.entry.state === "newer"
    ) {
      return { written: [], error: skillRefusalMessage(before.entry) };
    }
    const recheck = await inspectManagedSkill(options.root, dirRelative, desired, shipped, inputs);
    if (JSON.stringify(recheck.entry) !== JSON.stringify(before.entry)) {
      return {
        written: [],
        error: `Spin skill in ${dirRelative}/spin changed while checking; run spin skill status and try again.`,
      };
    }
    if (before.entry.state !== "current") {
      const skillPath = join(resolved.path, "spin");
      for (const entry of desired.entries) {
        const target = join(skillPath, entry.path);
        let current: string | undefined;
        try {
          current = await readFile(target, "utf8");
        } catch {
          current = undefined;
        }
        if (current === entry.content) continue;
        await mkdir(dirname(target), { recursive: true });
        await writeFileAtomic(target, entry.content);
        written.push(`${dirRelative}/spin/${entry.path}`);
      }
      const manifestPath = join(skillPath, SKILL_MANIFEST_FILENAME);
      let currentManifest: string | undefined;
      try {
        currentManifest = await readFile(manifestPath, "utf8");
      } catch {
        currentManifest = undefined;
      }
      if (currentManifest !== desired.manifestText) {
        await mkdir(dirname(manifestPath), { recursive: true });
        await writeFileAtomic(manifestPath, desired.manifestText);
        written.push(`${dirRelative}/spin/${SKILL_MANIFEST_FILENAME}`);
      }
      for (const path of before.obsolete) {
        await rm(join(skillPath, path), { force: true });
      }
    }
  }
  if (options.brandSkill === true) {
    const rendered = await renderBrandSkill(options.root, options.brandDir);
    if (rendered !== null) {
      const relative = `${resolved.relative}/${rendered.brand}-brand/${SKILL_FILENAME}`;
      const file = join(resolved.path, `${rendered.brand}-brand`, SKILL_FILENAME);
      await mkdir(dirname(file), { recursive: true });
      await writeFileAtomic(file, rendered.text);
      written.push(relative);
    }
  }
  return { written, error: null };
}

export async function projectSkillStatus(
  root: string,
  customDir?: string,
): Promise<{ dirs: SkillStatusEntry[] }> {
  const shipped = await resolveShippedSkill(root);
  const inputs = await resolveSkillInputs(root, {});
  const desired = renderGeneralSkill(shipped, inputs);
  const candidates = new Set<string>(KNOWN_SKILL_DIRS);
  if (customDir !== undefined && customDir.trim() !== "") {
    const resolved = await resolveSkillDir(root, customDir);
    if (!("error" in resolved)) candidates.add(resolved.relative);
  }
  const dirs: SkillStatusEntry[] = [];
  for (const dir of candidates) {
    const inspected = await inspectManagedSkill(root, dir, desired, shipped, inputs);
    dirs.push(inspected.entry);
  }
  return { dirs };
}
