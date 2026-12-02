import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "bun:test";

test("component copy reports an existing customized component without replacing it", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-copy-cli-"));
  const cli = new URL("../../src/cli/main.ts", import.meta.url).pathname;
  async function copy() {
    const proc = Bun.spawn([process.execPath, cli, "component", "copy", "select", "basic", "--root", root], { stdout: "pipe", stderr: "pipe" });
    const [code, stdout, stderr] = await Promise.all([proc.exited, new Response(proc.stdout).text(), new Response(proc.stderr).text()]);
    return { code, output: stdout + stderr };
  }
  try {
    const first = await copy();
    assert.equal(first.code, 0, first.output);
    const file = join(root, "spin", "components", "select", "basic.spin");
    assert.match(await readFile(file, "utf8"), /select/);
    const customized = '<button>My customized select</button>\n';
    await writeFile(file, customized);
    const second = await copy();
    assert.equal(second.code, 2, second.output);
    assert.match(second.output, /already exists.*select.*basic\.spin/i);
    assert.equal(await readFile(file, "utf8"), customized);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}, 30_000);
