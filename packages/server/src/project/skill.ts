/**
 * Project agent skill authoring: copying the general `spin` skill and
 * generating `<brand>-brand/SKILL.md` from the project's live brand files.
 */

import { COMPONENTS_DIR, PROJECT_DIR, SHORTCUTS_FILENAME } from "./facts.ts";
import { loadSpinIntegration } from "./integration.ts";
import { readProjectShortcutsFile } from "./sync.ts";
import { createRequire } from "node:module";
import { projectComponentFiles } from "./components.ts";

export const KNOWN_SKILL_DIRS = [
  ".agents/skills",
  ".claude/skills",
  ".cursor/skills",
] as const;

export function projectSkillText(brandDir: string, template: string): string {
  return template.replace(
    "## Start with the project",
    `## Start with the project\n\nThe project's brand lives in \`${brandDir}/\`.`,
  );
}

export async function resolveSkillDir(
  root: string,
  skillDir: string,
): Promise<{ path: string; relative: string } | { error: string }> {
  const { isAbsolute, normalize, relative, resolve } = await import("node:path");
  const trimmed = skillDir.trim();
  if (trimmed === "") {
    return { error: "skill directory must not be empty" };
  }
  if (isAbsolute(trimmed)) {
    return { error: `skill directory must be relative to the project root: ${trimmed}` };
  }
  const normalized = normalize(trimmed).replace(/\\/g, "/");
  if (normalized === ".." || normalized.startsWith("../")) {
    return { error: `skill directory escapes the project root: ${trimmed}` };
  }
  const absRoot = resolve(root);
  const absTarget = resolve(absRoot, normalized);
  const rel = relative(absRoot, absTarget);
  if (rel === "" || rel.startsWith("..")) {
    return { error: `skill directory escapes the project root: ${trimmed}` };
  }
  return { path: absTarget, relative: rel.replace(/\\/g, "/") };
}

/** The declared brand and components directory, when the integration can be read. */
async function declaredProjectFacts(root: string): Promise<{
  brand?: string;
  componentsDir?: string;
}> {
  try {
    const { integration } = await loadSpinIntegration(root);
    return {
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
  const { readdir, readFile } = await import("node:fs/promises");
  const { basename, isAbsolute, join, relative } = await import("node:path");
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

  try {
    const brandDoc = JSON.parse(await readFile(join(dir, "brand.json"), "utf8")) as {
      icons?: { collection?: string; stroke?: string };
    };
    if (typeof brandDoc.icons?.collection === "string") collection = brandDoc.icons.collection;
    if (typeof brandDoc.icons?.stroke === "string") stroke = brandDoc.icons.stroke;
  } catch {
    // brand.json is optional when tokens.json sits alone.
  }

  try {
    const tokensDoc = JSON.parse(await readFile(join(dir, "tokens.json"), "utf8")) as {
      $extends?: unknown;
      modes?: unknown;
    };
    if (typeof tokensDoc.$extends === "string") language = tokensDoc.$extends;
    if (Array.isArray(tokensDoc.modes)) {
      const validModes = tokensDoc.modes.filter((m): m is string => typeof m === "string");
      if (validModes.length > 0) modes = validModes;
    }
  } catch {
    return null;
  }

  let shortcuts: string[] = [];
  const declared = readProjectShortcutsFile(join(root, PROJECT_DIR));
  if (!declared.unreadable) {
    shortcuts = Object.keys(declared.shortcuts).sort();
  }

  const componentsDir = facts.componentsDir ?? COMPONENTS_DIR;
  const componentsPath = isAbsolute(componentsDir) ? componentsDir : join(root, componentsDir);
  const relDir = relative(root, componentsPath).replace(/\\/g, "/");
  const componentFiles = (await projectComponentFiles(root, componentsDir))
    .map((file) => relative(componentsPath, join(root, file)).replace(/\\/g, "/").replace(/\.spin$/, ""));

  const lines = [
    `---`,
    `name: ${brand}-brand`,
    `description: Project-specific Spin brand facts for ${brand}.`,
    `---`,
    ``,
    `# ${brand} Brand Contract`,
    ``,
    `- **Brand directory:** \`${relative(root, dir).replace(/\\/g, "/")}/\``,
    `- **Design language:** ${language ? `\`${language}\`` : "not declared in brand files"}`,
    `- **Modes:** ${modes?.join(", ") ?? "not declared in brand files"}`,
    `- **Icons:** ${collection ? `\`${collection}\`${stroke ? ` (${stroke})` : ""}` : "not declared in brand files"}`,
    ``,
    `These facts are a snapshot of project files. Read the current integration and theme before making changes; regenerate this skill when the project changes.`,
  ];

  if (shortcuts.length > 0) {
    lines.push(``, `## Project Shortcuts (\`${PROJECT_DIR}/${SHORTCUTS_FILENAME}\`)`, ``);
    for (const name of shortcuts) {
      lines.push(`- \`${name}\``);
    }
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
  const { mkdir, readFile, readdir, writeFile } = await import("node:fs/promises");
  const { dirname, join } = await import("node:path");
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
    const template = await readFile(join(source, "SKILL.md"), "utf8");
    const names = (await readdir(join(source, "references"), { withFileTypes: true }))
      .filter((entry) => entry.isFile())
      .map((entry) => entry.name)
      .sort();
    const references = await Promise.all(
      names.map(async (name) => ({
        name,
        content: await readFile(join(source, "references", name), "utf8"),
      })),
    );
    const dir = join(resolved.path, "spin");
    await mkdir(join(dir, "references"), { recursive: true });
    await writeFile(join(dir, "SKILL.md"), projectSkillText(brandDir, template), "utf8");
    written.push(`${resolved.relative}/spin/SKILL.md`);
    for (const reference of references) {
      await writeFile(join(dir, "references", reference.name), reference.content, "utf8");
      written.push(`${resolved.relative}/spin/references/${reference.name}`);
    }
  }

  if (options.brandSkill === true) {
    const rendered = await renderBrandSkill(options.root, options.brandDir);
    if (rendered !== null) {
      const dir = join(resolved.path, `${rendered.brand}-brand`);
      await mkdir(dir, { recursive: true });
      await writeFile(join(dir, "SKILL.md"), rendered.text, "utf8");
      written.push(`${resolved.relative}/${rendered.brand}-brand/SKILL.md`);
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
  const { access, readdir } = await import("node:fs/promises");
  const { join } = await import("node:path");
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
      await access(join(base, "spin", "SKILL.md"));
      general = true;
    } catch {
      general = false;
    }
    let brandSkill: string | null = null;
    const entries = await readdir(base, { withFileTypes: true }).catch(() => []);
    for (const entry of entries) {
      if (!entry.isDirectory() || !entry.name.endsWith("-brand")) continue;
      try {
        await access(join(base, entry.name, "SKILL.md"));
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
