import { describe, test } from "bun:test";
import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { PRIMITIVE_SHEETS } from "@spinjs/primitives/sheets";

const ROOT = resolve(import.meta.dir, "../../../..");

interface Manifest {
  readonly name: string;
  readonly exports?: Readonly<Record<string, unknown>>;
  readonly main?: string;
}

/**
 * Every workspace package the docs copy may name. `internal/check` is here
 * because the rendered-check page documents its internal import; it is not
 * published, and the page says so.
 */
function manifests(): ReadonlyMap<string, Manifest> {
  const out = new Map<string, Manifest>();
  const packageDirs = readdirSync(resolve(ROOT, "packages"), {
    withFileTypes: true,
  })
    .filter((entry) => entry.isDirectory())
    .map((entry) => resolve(ROOT, "packages", entry.name, "package.json"));
  packageDirs.push(resolve(ROOT, "internal/check/package.json"));
  for (const file of packageDirs) {
    const manifest = JSON.parse(readFileSync(file, "utf8")) as Manifest;
    out.set(manifest.name, manifest);
  }
  return out;
}

interface Mention {
  readonly pkg: string;
  readonly subpath: string;
}

function mentions(text: string): readonly Mention[] {
  const found = new Map<string, Mention>();
  // A `node_modules/@scope/name/...` path is a file on disk, not an import
  // specifier — the copy commands name files, not subpath exports.
  const stripped = text.replaceAll(/node_modules\/@[a-z0-9][a-z0-9-]*\/[a-z0-9./*-]+/g, "");
  for (const specifier of stripped.match(/@[a-z0-9][a-z0-9-]*\/[a-z0-9./-]+/g) ?? []) {
    const [scope, name, ...rest] = specifier.split("/");
    const pkg = `${scope}/${name}`;
    found.set(specifier, { pkg, subpath: rest.join("/") });
  }
  return [...found.values()];
}

/**
 * `spin/styles.css` imports are virtual stylesheets resolved by the plugin,
 * not package subpath exports. Mirror the entry parser's vocabulary plus the
 * live primitive sheet names so a missing sheet fails the docs gate.
 */
const VIRTUAL_STYLESHEETS: Readonly<Record<string, true>> = {
  "reset.css": true,
  "theme.css": true,
  "utilities.css": true,
  "primitives.css": true,
  "primitives/class.css": true,
};

function isVirtualStylesheet(subpath: string): boolean {
  if (VIRTUAL_STYLESHEETS[subpath] === true) return true;
  const classSheet = /^primitives\/class\/([^/]+)\.css$/.exec(subpath);
  if (classSheet !== null) {
    return PRIMITIVE_SHEETS[classSheet[1] ?? ""] !== undefined;
  }
  const tagSheet = /^primitives\/([^/]+)\.css$/.exec(subpath);
  if (tagSheet !== null) {
    return PRIMITIVE_SHEETS[tagSheet[1] ?? ""] !== undefined;
  }
  return false;
}

describe("docs content package mentions", () => {
  test("every named package and subpath exists in the workspace", () => {
    const available = manifests();
    const dir = resolve(import.meta.dir, "../content");
    for (const file of readdirSync(dir)) {
      if (!file.endsWith(".md")) continue;
      const text = readFileSync(resolve(dir, file), "utf8");
      for (const { pkg, subpath } of mentions(text)) {
        // The gate owns Spin's surface; other projects' packages are theirs.
        if (!pkg.startsWith("@spinjs/") && !pkg.startsWith("@spin/")) continue;
        const manifest = available.get(pkg);
        if (manifest === undefined) {
          throw new Error(`${file} names missing package ${pkg}`);
        }
        if (pkg === "@spinjs/dev" && subpath.endsWith(".css")) {
          if (!isVirtualStylesheet(subpath)) {
            throw new Error(
              `${file} names ${pkg}/${subpath}, which is not a spin/styles.css stylesheet`,
            );
          }
          continue;
        }
        if (subpath !== "") {
          if (manifest.exports?.[`./${subpath}`] === undefined) {
            throw new Error(
              `${file} names ${pkg}/${subpath}, which is not an export`,
            );
          }
        }
      }
    }
  });
});
