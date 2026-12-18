import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { test } from "bun:test";

const cli = resolve(import.meta.dir, "../../src/cli/main.ts");

async function invoke(root: string, args: string[]): Promise<{ code: number; output: string }> {
  const child = Bun.spawn([process.execPath, cli, ...args, "--root", root], {
    cwd: root,
    stdout: "pipe",
    stderr: "pipe",
  });
  const [code, stdout, stderr] = await Promise.all([
    child.exited,
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
  ]);
  return { code, output: stdout + stderr };
}

test("an existing project can install and explicitly refresh its agent skills", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-cli-skill-"));
  try {
    const init = await invoke(root, [
      "init",
      "--name",
      "acme",
      "--language",
      "minimal",
      "--bundler",
      "vite",
      "--linter",
      "none",
      "--yes",
    ]);
    assert.equal(init.code, 0, init.output);
    const install = await invoke(root, [
      "skill",
      "install",
      "--skill-dir",
      ".claude/skills",
      "--brand-skill",
    ]);
    assert.equal(install.code, 0, install.output);
    const skill = join(root, ".claude/skills/spin/SKILL.md");
    const content = await readFile(skill, "utf8");
    assert.match(content, /spin\/acme\//);
    assert.match(
      await readFile(join(root, ".claude/skills/spin/references/components.md"), "utf8"),
      /s\.Trigger/,
    );
    assert.match(await readFile(join(root, ".claude/skills/acme-brand/SKILL.md"), "utf8"), /acme/);

    const status = await invoke(root, ["skill", "status", "--skill-dir", ".claude/skills"]);
    assert.equal(status.code, 0, status.output);
    assert.match(status.output, /\.claude\/skills: spin skill current at /);
    assert.match(status.output, /supplied by @spinjs\/dev/);

    const manifestPath = join(root, ".claude/skills/spin/.spin-skill.json");
    const manifest = JSON.parse(await readFile(manifestPath, "utf8")) as {
      version: string;
      [key: string]: unknown;
    };
    const currentVersion = manifest.version;
    manifest.version = "0.0.1";
    await writeFile(manifestPath, JSON.stringify(manifest, null, 2));
    const outdated = await invoke(root, ["skill", "status", "--skill-dir", ".claude/skills"]);
    assert.equal(outdated.code, 0, outdated.output);
    assert.match(outdated.output, /\.claude\/skills: spin skill update available/);
    assert.match(outdated.output, /installed 0\.0\.1/);
    assert.match(outdated.output, /running /);
    const refresh = await invoke(root, ["skill", "install", "--skill-dir", ".claude/skills"]);
    assert.equal(refresh.code, 0, refresh.output);
    assert.equal(await readFile(skill, "utf8"), content);
    assert.equal(
      (JSON.parse(await readFile(manifestPath, "utf8")) as { version: string }).version,
      currentVersion,
    );
    const current = await invoke(root, ["skill", "status", "--skill-dir", ".claude/skills"]);
    assert.equal(current.code, 0, current.output);
    assert.match(current.output, /\.claude\/skills: spin skill current at /);

    await writeFile(skill, "stale instructions");
    const modified = await invoke(root, ["skill", "status", "--skill-dir", ".claude/skills"]);
    assert.equal(modified.code, 0, modified.output);
    assert.match(modified.output, /\.claude\/skills: spin skill modified/);
    const refused = await invoke(root, ["skill", "install", "--skill-dir", ".claude/skills"]);
    assert.equal(refused.code, 2, refused.output);
    assert.match(refused.output, /refusing to overwrite/);
    assert.match(refused.output, /SKILL\.md/);
    assert.equal(await readFile(skill, "utf8"), "stale instructions");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}, 30_000);

test("skill install explains when the destination escapes the project", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-cli-skill-"));
  try {
    const result = await invoke(root, ["skill", "install", "--skill-dir", "../elsewhere"]);
    assert.equal(result.code, 2, result.output);
    assert.match(result.output, /escapes the project root/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}, 30_000);

test("skill install reports when the requested brand skill cannot be generated", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-cli-skill-"));
  try {
    const result = await invoke(root, ["skill", "install", "--brand-skill"]);
    assert.equal(result.code, 2, result.output);
    assert.match(result.output, /brand skill.*no project brand/i);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}, 30_000);
