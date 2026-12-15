/**
 * Project agent skill authoring: copying the general `spin` skill and
 * generating `<brand>-brand/SKILL.md` from the project's live brand files.
 */

import { access, mkdir, readFile, readdir, rename, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { basename, dirname, isAbsolute, join, normalize, relative, resolve } from "node:path";
import { COMPONENTS_DIR, PROJECT_DIR } from "./facts.ts";
import { designSystemPrefixes, loadSpinIntegration } from "./integration.ts";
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

function posix(path: string): string {
  return path.replace(/\\/g, "/");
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

function projectSkillText(brandDir: string, template: string): string {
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

export async function renderBrandSkill(
  root: string,
  brandDir?: string,
): Promise<{ brand: string; text: string } | null> {
  const facts = await declaredProjectFacts(root);
  const resolvedBrandDir = brandDir ?? (facts.brand ? `${PROJECT_DIR}/${facts.brand}` : undefined);
  let brand = brandDir ? basename(brandDir) : facts.brand ?? (resolvedBrandDir ? basename(resolvedBrandDir) : undefined);

  if (brand === undefined) {
    const entries = await readdir(join(root, PROJECT_DIR), { withFileTypes: true }).catch(() => []);
    const firstDir = entries.find((entry) => entry.isDirectory());
    if (firstDir !== undefined) brand = firstDir.name;
  }
  if (brand === undefined) return null;

  const dir = resolvedBrandDir
    ? (isAbsolute(resolvedBrandDir) ? resolvedBrandDir : join(root, resolvedBrandDir))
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
  const relDir = posix(relative(root, componentsPath));
  const componentFiles = (await projectComponentFiles(root, componentsDir))
    .map((file) => posix(relative(componentsPath, join(root, file))).replace(/\.spin$/, ""));

  const lines = [
    `---`,
    `name: ${brand}-brand`,
    `description: Project-specific Spin brand facts for ${brand}.`,
    `---`,
    ``,
    `# ${brand} theme`,
    ``,
    `- **Brand directory:** \`${posix(relative(root, dir))}/\``,
    `- **Design language:** ${language ? `\`${language}\`` : "not declared in brand files"}`,
    `- **Modes:** ${modes?.join(", ") ?? "not declared in brand files"}`,
    `- **Icons:** ${collection ? `\`${collection}\`${stroke ? ` (${stroke})` : ""}` : "not declared in brand files"}`,
    ``,
    `These facts are a snapshot of project files. Read the current integration and theme before making changes; regenerate this skill when the project changes.`,
  ];

  const values = spentValues(tokensDoc);
  if (values.length > 0) {
    lines.push(``, `## Theme values`, ``, ...values);
  }

  if (componentFiles.length > 0) {
    lines.push(``, `## Project Components (\`${relDir}/\`)`, ``);
    for (const name of componentFiles) {
      lines.push(`- \`${name}\``);
    }
  }

  lines.push(``);
  return { brand, text: lines.join("\n") };
}

export async function installProjectSkills(options: {
  root: string;
  skillDir: string;
  general?: boolean;
  brandSkill?: boolean;
  brandDir?: string;
}): Promise<{ written: string[]; error: string | null }> {
  const resolved = await resolveSkillDir(options.root, options.skillDir);
  if ("error" in resolved) {
    return { written: [], error: resolved.error };
  }

  const facts = await declaredProjectFacts(options.root);
  const brandDir =
    options.brandDir ??
    (facts.brand ? `${PROJECT_DIR}/${facts.brand}` : `${PROJECT_DIR}/default`);
  const written: string[] = [];

  if (options.general !== false) {
    const packageRoot = dirname(createRequire(import.meta.url).resolve("@spinjs/dev/package.json"));
    const source = join(packageRoot, "skill");
    const template = await readFile(join(source, SKILL_FILENAME), "utf8");
    const names = (await readdir(join(source, "references"), { withFileTypes: true }))
      .filter((entry) => entry.isFile())
      .map((entry) => entry.name)
      .sort();
    const references = await Promise.all(
      names.map(async (name) => ({
        name,
        content: await readFile(join(source, REFERENCES_DIR, name), "utf8"),
      })),
    );
    const dir = join(resolved.path, "spin");
    const brand = basename(brandDir);
    const prefix = facts.importPrefix ?? `${brand}-ui`;
    const forProject = (text: string) =>
      text.replaceAll("<brand>-ui/", `${prefix}/`).replaceAll("<brand>-brand/", `${brand}-brand/`);
    await mkdir(join(dir, REFERENCES_DIR), { recursive: true });
    await writeFileAtomic(join(dir, SKILL_FILENAME), forProject(projectSkillText(brandDir, template)));
    written.push(`${resolved.relative}/spin/${SKILL_FILENAME}`);
    for (const reference of references) {
      await writeFileAtomic(join(dir, REFERENCES_DIR, reference.name), forProject(reference.content));
      written.push(`${resolved.relative}/spin/${REFERENCES_DIR}/${reference.name}`);
    }
  }

  if (options.brandSkill === true) {
    const rendered = await renderBrandSkill(options.root, options.brandDir);
    if (rendered !== null) {
      const dir = join(resolved.path, `${rendered.brand}-brand`);
      await mkdir(dir, { recursive: true });
      await writeFileAtomic(join(dir, SKILL_FILENAME), rendered.text);
      written.push(`${resolved.relative}/${rendered.brand}-brand/${SKILL_FILENAME}`);
    }
  }

  return { written, error: null };
}

export async function projectSkillStatus(
  root: string,
  customDir?: string,
): Promise<{
  dirs: Array<{ dir: string; general: boolean; brandSkill: string | null }>;
}> {
  const candidates = new Set<string>(KNOWN_SKILL_DIRS);
  if (customDir !== undefined && customDir.trim() !== "") {
    const resolved = await resolveSkillDir(root, customDir);
    if (!("error" in resolved)) candidates.add(resolved.relative);
  }

  const dirs: Array<{ dir: string; general: boolean; brandSkill: string | null }> = [];
  for (const dir of candidates) {
    const base = join(root, dir);
    let general = false;
    try {
      await access(join(base, "spin", SKILL_FILENAME));
      general = true;
    } catch {
      general = false;
    }
    let brandSkill: string | null = null;
    const entries = await readdir(base, { withFileTypes: true }).catch(() => []);
    for (const entry of entries) {
      if (!entry.isDirectory() || !entry.name.endsWith("-brand")) continue;
      try {
        await access(join(base, entry.name, SKILL_FILENAME));
        brandSkill = entry.name;
        break;
      } catch {
        // Ignore directory without SKILL.md.
      }
    }
    dirs.push({ dir, general, brandSkill });
  }
  return { dirs };
}
