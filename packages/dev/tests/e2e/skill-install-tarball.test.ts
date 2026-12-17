import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { test } from "bun:test";
import manifest from "../../package.json";

const repo = resolve(import.meta.dir, "../../../..");
const tarballs = resolve(repo, process.env.SPIN_TARBALL_DIR ?? "dist-tarballs");

async function run(root: string, command: string[]): Promise<{ code: number; output: string }> {
  const child = Bun.spawn(command, { cwd: root, stdout: "pipe", stderr: "pipe" });
  const timer = setTimeout(() => child.kill(), 120_000);
  const [code, stdout, stderr] = await Promise.all([
    child.exited,
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
  ]).finally(() => clearTimeout(timer));
  return { code, output: stdout + stderr };
}

async function invoke(root: string, command: string[]): Promise<string> {
  const result = await run(root, command);
  assert.equal(result.code, 0, `${command.join(" ")}\n${result.output}`);
  return result.output;
}

test("the installed CLI adds and refreshes a skill without reinitializing a project", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-packed-skill-"));
  try {
    await writeFile(
      join(root, "package.json"),
      JSON.stringify({ name: "packed-skill", private: true, type: "module" }),
    );
    await invoke(root, [
      "npm",
      "install",
      "--no-audit",
      "--no-fund",
      join(tarballs, `spinjs-spin-${manifest.version}.tgz`),
      join(tarballs, `spinjs-dev-${manifest.version}.tgz`),
    ]);
    const spin = join(root, "node_modules/.bin/spin");
    await invoke(root, [
      spin,
      "init",
      "--yes",
      "--bundler",
      "vite",
      "--linter",
      "none",
      "--name",
      "acme",
    ]);
    await invoke(root, [
      spin,
      "skill",
      "install",
      "--skill-dir",
      ".cursor/skills",
      "--brand-skill",
    ]);
    const skill = join(root, ".cursor/skills/spin/SKILL.md");
    const original = await readFile(skill, "utf8");
    assert.match(original, /spin\/acme\//);
    const reference = await readFile(join(root, ".cursor/skills/spin/references/components.md"), "utf8");
    assert.match(reference, /s\.Trigger/);
    assert.match(reference, /import "acme-ui\/components"/);
    assert.match(original, /from "acme-ui\/primitives"/);
    assert.match(await readFile(join(root, ".cursor/skills/acme-brand/SKILL.md"), "utf8"), /acme/);

    const skillDir = ".cursor/skills";
    const statusOutput = await invoke(root, [spin, "skill", "status", "--skill-dir", skillDir]);
    assert.match(statusOutput, /\.cursor\/skills: spin skill current at /);
    const manifestPath = join(root, skillDir, "spin/.spin-skill.json");
    const installedManifest = JSON.parse(await readFile(manifestPath, "utf8")) as {
      version: string;
      [key: string]: unknown;
    };
    assert.equal(installedManifest.version, manifest.version);

    const devPackagePath = join(root, "node_modules/@spinjs/dev/package.json");
    const devManifest = JSON.parse(await readFile(devPackagePath, "utf8")) as {
      version: string;
      [key: string]: unknown;
    };
    devManifest.version = "99.0.0";
    await writeFile(devPackagePath, JSON.stringify(devManifest, null, 2));
    const outdated = await invoke(root, [spin, "skill", "status", "--skill-dir", skillDir]);
    assert.match(outdated, /\.cursor\/skills: spin skill update available/);
    assert.match(outdated, /running 99\.0\.0/);
    await invoke(root, [spin, "skill", "install", "--skill-dir", skillDir]);
    assert.equal(await readFile(skill, "utf8"), original);
    assert.equal(
      (JSON.parse(await readFile(manifestPath, "utf8")) as { version: string }).version,
      "99.0.0",
    );
    const current = await invoke(root, [spin, "skill", "status", "--skill-dir", skillDir]);
    assert.match(current, /\.cursor\/skills: spin skill current at 99\.0\.0/);
    assert.match(await readFile(join(root, ".cursor/skills/acme-brand/SKILL.md"), "utf8"), /acme/);

    await writeFile(skill, "outdated");
    const modified = await invoke(root, [spin, "skill", "status", "--skill-dir", skillDir]);
    assert.match(modified, /\.cursor\/skills: spin skill modified/);
    const refused = await run(root, [spin, "skill", "install", "--skill-dir", skillDir]);
    assert.equal(refused.code, 2, refused.output);
    assert.match(refused.output, /refusing to overwrite/);
    assert.equal(await readFile(skill, "utf8"), "outdated");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}, 180_000);
