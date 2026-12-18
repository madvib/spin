import { readdir, readFile, stat } from "node:fs/promises";
import { join } from "node:path";
import { projectSourceFiles } from "@spinjs/server/project/sources";
import {
  expandBraces,
  isIncluded,
  segmentMatcher,
  type ContentMap,
  type ContentOptions,
} from "./content-map.ts";

export {
  expandBraces,
  isIncluded,
  joinContent,
  matchFiles,
  scanFileMap,
  type ContentMap,
  type ContentOptions,
} from "./content-map.ts";

/**
 * Every file a glob admits, in directory-read order.
 *
 * `**` descends, `*` and `?` match within one segment. A directory that
 * cannot be read is skipped rather than thrown on — a node_modules symlink
 * should not fail a stylesheet.
 */
export async function globFiles(pattern: string): Promise<string[]> {
  const segments = pattern.split("/").filter((part) => part.length > 0);
  let candidates: string[] = [pattern.startsWith("/") ? "/" : "."];
  for (const segment of segments) {
    if (segment === "**") {
      const descended: string[] = [];
      for (const candidate of candidates) {
        const nested = await recurse(candidate);
        descended.push(candidate, ...nested);
      }
      candidates = descended;
      continue;
    }
    const matcher = segmentMatcher(segment);
    const next: string[] = [];
    for (const candidate of candidates) {
      for (const entry of await readdirSafe(candidate)) {
        if (matcher.test(entry)) next.push(join(candidate, entry));
      }
    }
    candidates = next;
  }
  const files: string[] = [];
  for (const candidate of candidates) {
    if (await isFile(candidate)) files.push(candidate);
  }
  return files;
}

async function recurse(dir: string): Promise<string[]> {
  const out: string[] = [];
  for (const entry of await readdirSafe(dir)) {
    const path = join(dir, entry);
    if (await isFile(path)) continue;
    out.push(path, ...(await recurse(path)));
  }
  return out;
}

async function readdirSafe(dir: string): Promise<string[]> {
  try {
    return await readdir(dir);
  } catch {
    return [];
  }
}

async function isFile(path: string): Promise<boolean> {
  try {
    return (await stat(path)).isFile();
  } catch {
    return false;
  }
}

/**
 * Read every file the globs admit, keyed by path.
 *
 * A file that cannot be read is skipped rather than thrown on: the globs in
 * a user's config are not curated, and one unreadable path should not fail
 * a stylesheet.
 */
export async function scanContent(
  options: ContentOptions,
  root: string,
  includeProjectSources = false,
): Promise<ContentMap> {
  const include = options.pipeline?.include ?? [];
  const exclude = options.pipeline?.exclude ?? [];
  const files: ContentMap = new Map();
  async function add(path: string): Promise<void> {
    if (files.has(path) || !isIncluded(path, include, exclude)) return;
    try {
      files.set(path, await readFile(path, "utf8"));
    } catch {
      // A file can disappear between discovery and reading.
    }
  }
  for (const pattern of options.filesystem ?? []) {
    const absolute = /^([a-z]:)?[/\\]/i.test(pattern) ? pattern : join(root, pattern);
    for (const glob of expandBraces(absolute)) {
      for (const path of await globFiles(glob)) {
        await add(path);
      }
    }
  }
  if (includeProjectSources) {
    for (const path of await projectSourceFiles(root)) await add(path);
  }
  return files;
}
