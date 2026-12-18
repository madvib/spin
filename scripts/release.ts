/**
 * Release preparation: bump the two published manifests to a tag's version
 * and print the remaining release steps. Dry run unless `--apply`.
 *
 *   bun run scripts/release.ts v0.4.1            # print the plan, change nothing
 *   bun run scripts/release.ts v0.4.1 --apply    # bump manifests + refresh lockfile
 *   bun run scripts/release.ts v0.4.0 --no-bump  # plan for an already-bumped tree
 *
 * The script never commits or tags: review the bump diff, commit it, then
 * tag the bump commit and push main and the tag.
 */

import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dir, "..");
const MANIFESTS = ["packages/runtime/package.json", "packages/dev/package.json"] as const;

function git(args: string[]): string {
  return execFileSync("git", args, { cwd: ROOT, encoding: "utf8" }).trim();
}

function fail(message: string): never {
  console.error(`release: ${message}`);
  process.exit(1);
}

const args = process.argv.slice(2);
const tag = args.find((arg) => !arg.startsWith("--"));
const apply = args.includes("--apply");
const noBump = args.includes("--no-bump");

if (tag === undefined || !/^v[0-9]+\.[0-9]+\.[0-9]+(-[0-9A-Za-z.-]+)?$/.test(tag)) {
  fail("usage: bun run scripts/release.ts <vX.Y.Z> [--apply] [--no-bump]");
}
const version = tag.slice(1);

const dirty = git(["status", "--porcelain"]);
if (dirty !== "") fail(`working tree is not clean:\n${dirty}`);

const versions = MANIFESTS.map((path) => {
  const text = readFileSync(join(ROOT, path), "utf8");
  const match = text.match(/"version":\s*"([^"]+)"/);
  if (match === null) fail(`${path} has no version field`);
  return { path, text, current: match[1]! };
});

if (noBump) {
  for (const { path, current } of versions) {
    if (current !== version) {
      fail(`${path} is ${current}, tag is ${version}; drop --no-bump to bump, or fix the manifests`);
    }
  }
} else {
  for (const { path, current } of versions) {
    if (current === version) fail(`${path} is already ${version}; use --no-bump`);
  }
}

let mainCi = "not checked (install gh to verify)";
try {
  const runs = execFileSync("gh", ["run", "list", "--branch", "main", "--limit", "1", "--json", "conclusion"], {
    cwd: ROOT,
    encoding: "utf8",
  });
  const parsed = JSON.parse(runs) as { conclusion: string }[];
  mainCi = parsed[0]?.conclusion ?? "no runs found";
} catch {
  // gh unavailable or unauthenticated: the checklist below still applies.
}

console.log(`release plan for ${tag} (${apply ? "apply" : "dry run"})`);
for (const { path, current } of versions) {
  console.log(`  ${path}: ${current} -> ${noBump ? current : version}`);
}
console.log(`  latest main CI conclusion: ${mainCi}`);
console.log("steps after the bump:");
console.log("  1. review the diff (two manifests + bun.lock only)");
console.log("  2. commit: release: bump @spinjs/spin and @spinjs/dev to " + version);
console.log("  3. bun run codegen:check && bun run check && bun run check:dist");
console.log(`  4. push main, then: git tag ${tag} && git push origin ${tag}`);
console.log("  5. watch the publish workflow; verify with: npm view @spinjs/spin@"
  + version + " version && npm view @spinjs/dev@" + version + " version");
console.log("  6. smoke: in a scratch dir, bunx @spinjs/dev@latest --help (or the tagged version)");

if (!apply) {
  console.log("\ndry run: nothing written. Re-run with --apply to bump.");
  process.exit(0);
}

for (const { path, text } of versions) {
  if (!noBump) writeFileSync(join(ROOT, path), text.replace(/"version":\s*"[^"]+"/, `"version": "${version}"`));
}
if (!noBump) {
  execFileSync("bun", ["install"], { cwd: ROOT, stdio: "inherit" });
}
console.log("bumped. Next: review `git diff`, commit, then tag and push (steps above).");
