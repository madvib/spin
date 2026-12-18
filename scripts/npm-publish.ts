/**
 * Idempotent npm publish for one packed tarball.
 */

import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";

export interface PublishTarget {
  pkg: string;
  version: string;
  tag: string;
  tarball: string;
  shasum: string;
}

export interface NpmRegistry {
  versionShasum(pkg: string, version: string): Promise<string | null>;
  tagVersion(pkg: string, tag: string): Promise<string | null>;
  publish(tarball: string, tag: string): Promise<void>;
  addTag(pkg: string, version: string, tag: string): Promise<void>;
}

const KNOWN_TAGS: Record<string, true> = { alpha: true, beta: true, preview: true, rc: true };

export function distTagForReleaseTag(tag: string): string {
  const match = /^v\d+\.\d+\.\d+(?<prerelease>-[0-9A-Za-z.-]+)?$/.exec(tag);
  if (match === null) {
    throw new Error(
      `release tag '${tag}' is not an exact semver tag; refusing to choose an npm dist-tag`,
    );
  }
  const prerelease = match.groups?.prerelease;
  if (prerelease === undefined) return "latest";
  const label = prerelease.slice(1).split(".")[0]?.toLowerCase() ?? "";
  if (KNOWN_TAGS[label] !== true) {
    const base = tag.slice(0, tag.indexOf("-"));
    throw new Error(
      `release tag '${tag}' carries an unknown prerelease '${prerelease}'; refusing to publish it as latest. ` +
        `Use -alpha, -beta, -preview, or -rc (for example ${base}-rc.1), or a stable version for latest.`,
    );
  }
  return label;
}

function parseVersion(version: string): { core: number[]; pre: (number | string)[] | null } {
  const dash = version.indexOf("-");
  const core = (dash === -1 ? version : version.slice(0, dash)).split(".").map(Number);
  const pre =
    dash === -1
      ? null
      : version
          .slice(dash + 1)
          .split(".")
          .map((id) => (/^\d+$/.test(id) ? Number(id) : id));
  return { core, pre };
}

export function compareVersions(a: string, b: string): number {
  const pa = parseVersion(a);
  const pb = parseVersion(b);
  for (let i = 0; i < 3; i++) {
    const diff = (pa.core[i] ?? 0) - (pb.core[i] ?? 0);
    if (diff !== 0) return diff < 0 ? -1 : 1;
  }
  if (pa.pre === null && pb.pre === null) return 0;
  if (pa.pre === null) return 1;
  if (pb.pre === null) return -1;
  const len = Math.max(pa.pre.length, pb.pre.length);
  for (let i = 0; i < len; i++) {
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

export async function ensurePublishedPackage(
  registry: NpmRegistry,
  target: PublishTarget,
): Promise<string> {
  const { pkg, version, tag, tarball, shasum } = target;
  const published = await registry.versionShasum(pkg, version);
  if (published === null) {
    if (tag === "latest") {
      const current = await registry.tagVersion(pkg, "latest");
      if (current !== null && compareVersions(current, version) > 0) {
        throw new Error(
          `${pkg}@${version} is not on the registry, but latest already points at ${current}. ` +
            `Publishing with --tag latest would move latest backwards. ` +
            `Publish the backport under a non-latest tag instead: npm publish ${tarball} --access public --tag <tag> --provenance`,
        );
      }
    }
    await registry.publish(tarball, tag);
    return `published ${pkg}@${version} with tag '${tag}'`;
  }
  if (published !== shasum) {
    throw new Error(
      `${pkg}@${version} is already on the registry with different content (shasum mismatch). ` +
        `Refusing to overwrite it. ` +
        `A mismatch also follows a local rebuild: a retried tarball only matches when built from the tagged commit without changes. ` +
        `If the registry copy is the intended release, this retry has nothing to do; ` +
        `if the local tarball is the intended release, publish it under a new version instead — never overwrite the existing one. ` +
        `Compare with: npm view ${pkg}@${version} dist.shasum`,
    );
  }
  const current = await registry.tagVersion(pkg, tag);
  if (current === version) {
    return `already published: ${pkg}@${version} already carries tag '${tag}'`;
  }
  if (tag === "latest" && current !== null && compareVersions(current, version) > 0) {
    throw new Error(
      `${pkg}@${version} is already on the registry, but latest already points at ${current}. ` +
        `Leaving latest where it is. ` +
        `If this re-run intended to repair the '${tag}' tag, move it explicitly once a human confirms: npm dist-tag add ${pkg}@${version} ${tag}`,
    );
  }
  await registry.addTag(pkg, version, tag);
  return `repaired tag '${tag}' to point at ${pkg}@${version}`;
}

async function runNpm(
  args: string[],
  inherit: boolean,
): Promise<{ code: number; stdout: string; stderr: string }> {
  const proc = Bun.spawn(["npm", ...args], {
    stdout: inherit ? "inherit" : "pipe",
    stderr: inherit ? "inherit" : "pipe",
  });
  const [code, stdout, stderr] = await Promise.all([
    proc.exited,
    inherit ? "" : new Response(proc.stdout).text(),
    inherit ? "" : new Response(proc.stderr).text(),
  ]);
  if (!inherit && code === 0 && stderr !== "") process.stderr.write(stderr);
  return { code, stdout, stderr };
}

function npmRegistry(): NpmRegistry {
  return {
    async versionShasum(pkg, version) {
      const { code, stdout, stderr } = await runNpm(["view", `${pkg}@${version}`, "dist.shasum", "--json"], false);
      if (code !== 0) {
        const detail = `${stdout}\n${stderr}`;
        if (/E404|404 Not Found/.test(detail)) return null;
        throw new Error(`npm view ${pkg}@${version} failed (exit ${code}):\n${detail.trim()}`);
      }
      try {
        return JSON.parse(stdout) as string;
      } catch (cause) {
        throw new Error(`npm view ${pkg}@${version} returned invalid JSON: ${stdout.trim() || "(empty output)"}`, { cause });
      }
    },
    async tagVersion(pkg, tag) {
      const { code, stdout, stderr } = await runNpm(["view", pkg, "dist-tags", "--json"], false);
      if (code !== 0) {
        const detail = `${stdout}\n${stderr}`;
        if (/E404|404 Not Found/.test(detail)) return null;
        throw new Error(`npm view ${pkg} dist-tags failed (exit ${code}):\n${detail.trim()}`);
      }
      try {
        return ((JSON.parse(stdout) as Record<string, string>)[tag] ?? null) as string | null;
      } catch (cause) {
        throw new Error(`npm view ${pkg} dist-tags returned invalid JSON: ${stdout.trim() || "(empty output)"}`, { cause });
      }
    },
    async publish(tarball, tag) {
      const { code } = await runNpm(
        ["publish", tarball, "--access", "public", "--tag", tag, "--provenance"],
        true,
      );
      if (code !== 0) {
        throw new Error(
          `npm publish ${tarball} --tag ${tag} failed (exit ${code}). ` +
            `Re-running this step is safe: versions already on the registry with identical content are skipped after their shasum is verified. ` +
            `A rebuilt tarball with different content is not skipped — the step stops at the shasum check so a human decides; release a new version instead of overwriting it.`,
        );
      }
    },
    async addTag(pkg, version, tag) {
      const { code } = await runNpm(["dist-tag", "add", `${pkg}@${version}`, tag], true);
      if (code !== 0) {
        throw new Error(
          `npm dist-tag add ${pkg}@${version} ${tag} failed (exit ${code}). ` +
            `Re-run this step once the registry is reachable: the repair is idempotent.`,
        );
      }
    },
  };
}

async function main(): Promise<void> {
  if (process.argv[2] === "dist-tag") {
    try {
      process.stdout.write(`${distTagForReleaseTag(process.argv[3] ?? "")}\n`);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      process.stderr.write(`::error::${message}\n`);
      process.exit(1);
    }
    return;
  }
  const version = process.argv[2] ?? "";
  const tag = process.argv[3] ?? "";
  const pkg = process.argv[4] ?? "";
  const tarball = process.argv[5] ?? "";
  if (version === "" || tag === "" || pkg === "" || tarball === "") {
    process.stderr.write("usage: npm-publish.ts <version> <tag> <package> <tarball>\n");
    process.exit(2);
  }
  if (tag !== "latest" && tag !== "alpha" && tag !== "beta" && tag !== "preview" && tag !== "rc") {
    process.stderr.write(`::error::refusing to publish ${pkg}@${version} under unknown dist-tag '${tag}'\n`);
    process.exit(1);
  }
  const shasum = createHash("sha1").update(await readFile(tarball)).digest("hex");
  try {
    const outcome = await ensurePublishedPackage(npmRegistry(), { pkg, version, tag, tarball, shasum });
    process.stdout.write(`${outcome}\n`);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(`::error::${message}\n`);
    process.exit(1);
  }
}

if (import.meta.main) await main();
