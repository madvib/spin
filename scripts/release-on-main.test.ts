import { expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const script = resolve(import.meta.dir, "release-on-main.ts");

function git(cwd: string, ...args: string[]): void {
  const result = Bun.spawnSync(["git", ...args], { cwd, stdout: "pipe", stderr: "pipe" });
  if (result.exitCode !== 0) throw new Error(result.stderr.toString());
}

function release(cwd: string, tag: string) {
  return Bun.spawnSync([process.execPath, script, tag], { cwd, stdout: "pipe", stderr: "pipe" });
}

test("release tags must point to commits merged into main", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-release-ref-"));
  try {
    git(root, "init", "--quiet");
    const commit = (message: string) => git(root, "-c", "user.name=Release Test", "-c", "user.email=release@example.com", "-c", "commit.gpgsign=false", "commit", "--allow-empty", "--quiet", "-m", message);
    commit("release");
    git(root, "tag", "v0.3.0");
    commit("later main change");
    git(root, "update-ref", "refs/remotes/origin/main", "HEAD");

    const merged = release(root, "v0.3.0");
    expect(merged.exitCode).toBe(0);
    expect(merged.stdout.toString()).toContain("v0.3.0 is reachable from origin/main");

    commit("unmerged release");
    git(root, "tag", "v0.4.0");
    const unmerged = release(root, "v0.4.0");
    expect(unmerged.exitCode).toBe(1);
    expect(unmerged.stderr.toString()).toContain("v0.4.0 is not reachable from origin/main");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
