/**
 * The project's themes, as served by the daemon. The daemon merges at
 * request time, so themes added or forked while the studio runs are
 * visible without a rebuild; the studio's own chrome is not in this list.
 */

import { spinClient } from "./client.ts";

/** A theme the studio found, with the state the editor needs to show it. */
export interface StudioTheme {
  /** File stem, and the name written back to disk. */
  name: string;
  /** The raw JSON text, which is what an author edits. */
  text: string;
  /**
   * Path relative to the workspace, shown so the author knows what they are
   * editing — `null` while the theme is a brand or verbatim theme no copy has forked.
   */
  file: string | null;
  /** Where the theme is served from, when the daemon says. Absent from old daemons. */
  origin?: "local" | "brand" | "verbatim";
}

/** The `spin.ts` policy a project applies to its utilities. */
export interface ProjectPolicy {
  readonly brand?: string;
  readonly utilities?: "*" | readonly string[];
  readonly strictness?: "strict" | "balanced" | "lenient";
  readonly include?: readonly string[];
  readonly prefix?: string;
}

/** The upstream design system a consumer app reads. */
export interface ProjectDesignSystem {
  readonly name: string;
  readonly root: string | null;
  readonly external: boolean;
}

/** Which side of the DS boundary this project sits on, and what it may write. */
export interface ProjectTopology {
  readonly role: "design-system" | "consumer";
  readonly writable: boolean;
  readonly integrationFile: string | null;
  readonly designSystem?: ProjectDesignSystem;
  readonly policy: ProjectPolicy;
}

/** What a project root looks like to the daemon; the `spin/` directory is the project mark. */
export interface ProjectReport {
  /** The root that was examined. */
  readonly root: string;
  /** Whether the `spin/` directory is there — the mark of a spin project. */
  readonly spin: boolean;
  /** Whether an uno config is there, which is where the preset gets wired. */
  readonly uno: boolean;
  /** Whether the uno config names the spin preset. */
  readonly wired: boolean;
  /** The themes `spin/` holds, if it holds any. */
  readonly themes: readonly string[];
  /** Resolved design-system vs. consumer-app topology and `spin.ts` policy. */
  readonly topology?: ProjectTopology;
}

/** The project the daemon serves. */
export async function currentProject(): Promise<ProjectReport> {
  return (await spinClient()).project.current({});
}

type MutationResult = { readonly error?: string | null };

/** Normalizes a daemon mutation result to the `{ error }` shape callers handle. */
function errorResult(result: MutationResult): { error: string | null } {
  return { error: result.error ?? null };
}

/** Creates the project: the themes directory, a first theme, and the uno config. */
export async function initProject(
  root: string,
  name: string,
  language: string,
): Promise<{ error: string | null }> {
  return errorResult(await (await spinClient()).project.init({ root, name, language }));
}

/** Every theme in the project's themes directory. */
export async function listProjectThemes(): Promise<StudioTheme[]> {
  const listed = await (await spinClient()).project.themes.list({});
  return listed.map((theme) => ({
    name: theme.name,
    text: theme.text,
    file: theme.file,
    origin: theme.origin ?? undefined,
  }));
}

/** A facet the project holds: a name and the axis it files under. */
export interface StudioFacet {
  readonly name: string;
  readonly kind: "palette" | "spacing";
}

/** Every facet in the project's themes directory, flat and brand-dir alike. */
export async function listFacets(): Promise<StudioFacet[]> {
  return (await spinClient()).project.themes.facets({});
}

/**
 * Write one theme to disk. The studio's save is explicit: nothing persists
 * until the author says so, and this is the only call that changes disk.
 */
export async function saveTheme(
  name: string,
  text: string,
): Promise<{ error: string | null }> {
  return errorResult(await (await spinClient()).project.themes.write({ name, text }));
}

/** Re-reads one theme from disk, discarding unsaved edits to it. */
export async function loadProjectTheme(
  name: string,
): Promise<string | undefined> {
  const read = await (await spinClient()).project.themes.read({ name });
  return read.text ?? undefined;
}

/** The brand facts the overview header names: the brand, and its design language. */
export interface BrandFacts {
  readonly name: string;
  readonly designLanguage: string | undefined;
  /** The brand's layers by relative file, for per-leaf origin. */
  readonly layers: Record<string, unknown>;
}

/** The active theme's brand, when backed by one; `undefined` otherwise. */
export async function brandFacts(root: string, theme: string): Promise<BrandFacts | undefined> {
  const report = await (await spinClient()).project.brand.get({ root, brand: theme });
  if (!report.valid) return undefined;
  const tokens = report.layers["tokens.json"];
  const extendsOf = typeof tokens === "object" && tokens !== null
    ? (tokens as Record<string, unknown>)["$extends"]
    : undefined;
  return {
    name: report.name,
    designLanguage: typeof extendsOf === "string" ? extendsOf : undefined,
    layers: report.layers as Record<string, unknown>,
  };
}

/** Duplicates a theme — a project file, or an unforked design language. The copy's name is the new theme's name. */
export async function copyTheme(
  from: string,
  to: string,
): Promise<{ error: string | null }> {
  return errorResult(await (await spinClient()).project.themes.copy({ from, to }));
}

/** Renames a brand: its directory, its seating, and the name inside. Only `spin/<brand>/` directories rename. */
export async function renameBrand(
  root: string,
  brand: string,
  to: string,
): Promise<{ error: string | null }> {
  return errorResult(await (await spinClient()).project.brand.rename({ root, brand, to }));
}

/** Writes one facet file beside the theme it composes over, shape-checked before write. */
export async function createFacet(
  base: string,
  name: string,
  kind: "palette" | "spacing",
  tokens: Record<string, unknown>,
): Promise<{ error: string | null }> {
  return errorResult(await (await spinClient()).project.themes.createFacet({ base, name, kind, tokens }));
}

/** Deletes a theme from disk. The caller confirms; this does not ask. */
export async function removeTheme(
  name: string,
): Promise<{ error: string | null }> {
  return errorResult(await (await spinClient()).project.themes.remove({ name }));
}

/** The message a refused call reports, preferring validator issues carried in `data`. */
export function problemText(error: unknown): string {
  const detail = issueDetail(error);
  if (detail !== undefined) return detail;
  if (error instanceof Error) return error.message;
  return String(error);
}

/** The validator's issues joined into one message, when the rejection carries them. */
function issueDetail(error: unknown): string | undefined {
  if (typeof error !== "object" || error === null) return undefined;
  const data = (error as { data?: unknown }).data;
  const issues = readIssues(data);
  if (issues.length === 0) return undefined;
  return issues.join("; ");
}

/** The issues inside a rejection's data, however it carries them. */
function readIssues(data: unknown): string[] {
  const list = Array.isArray(data)
    ? data
    : typeof data === "object" && data !== null &&
        Array.isArray((data as { issues?: unknown }).issues)
    ? (data as { issues: unknown[] }).issues
    : [];
  const out: string[] = [];
  for (const issue of list) {
    if (typeof issue !== "object" || issue === null) continue;
    const record = issue as { message?: unknown; path?: unknown };
    const message = typeof record.message === "string" ? record.message : "";
    const path = issuePath(record.path);
    if (message === "") continue;
    out.push(path === "" ? message : `${path}: ${message}`);
  }
  return out;
}

/** The dotted path an issue names. */
function issuePath(path: unknown): string {
  if (typeof path === "string") return path;
  if (!Array.isArray(path)) return "";
  return path
    .map((step) => {
      if (typeof step === "string") return step;
      if (typeof step === "object" && step !== null) {
        const key = (step as { key?: unknown }).key;
        if (typeof key === "string") return key;
        if (typeof key === "number") return String(key);
      }
      return "";
    })
    .filter((segment) => segment !== "")
    .join(".");
}
