import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { test } from "bun:test";
import manifest from "../../package.json";

const repo = resolve(import.meta.dir, "../../../..");
const tarballs = resolve(repo, process.env.SPIN_TARBALL_DIR ?? "dist-tarballs");

async function invoke(root: string, command: string[]): Promise<void> {
  const child = Bun.spawn(command, { cwd: root, stdout: "pipe", stderr: "pipe" });
  const timer = setTimeout(() => child.kill(), 120_000);
  const [code, stdout, stderr] = await Promise.all([
    child.exited,
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
  ]).finally(() => clearTimeout(timer));
  assert.equal(code, 0, `${command.join(" ")}\n${stdout}${stderr}`);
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
      join(tarballs, `spinjs-runtime-${manifest.version}.tgz`),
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
    await writeFile(skill, "outdated");
    await invoke(root, [spin, "skill", "install", "--skill-dir", ".cursor/skills"]);
    assert.equal(await readFile(skill, "utf8"), original);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}, 180_000);
