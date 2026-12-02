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
    await writeFile(skill, "stale instructions");
    const refresh = await invoke(root, ["skill", "install", "--skill-dir", ".claude/skills"]);
    assert.equal(refresh.code, 0, refresh.output);
    assert.equal(await readFile(skill, "utf8"), content);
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
