import { test } from "bun:test";
import assert from "node:assert/strict";
import { withStartupTimeout } from "../playground/embed-startup.ts";

test("a fast mount resolves with its value", async () => {
  assert.equal(await withStartupTimeout(Promise.resolve("mounted"), 50, "too slow"), "mounted");
});

test("a failing mount rejects with its own error", async () => {
  await assert.rejects(
    withStartupTimeout(Promise.reject(new Error("host unreachable")), 50, "too slow"),
    /host unreachable/,
  );
});

test("a hung mount rejects with the timeout message", async () => {
  await assert.rejects(
    withStartupTimeout(new Promise<string>(() => {}), 10, "The playground took too long to start."),
    /took too long to start/,
  );
});

test("the vendored embed tarball carries the current SDK surface", async () => {
  const { execFileSync } = await import("node:child_process");
  const tarball = new URL("../../vendor/jibe-embed-local.tgz", import.meta.url).pathname;
  const list = execFileSync("tar", ["-tzf", tarball], { encoding: "utf8" })
    .split("\n")
    .filter(Boolean)
    .sort();
  const expected = [
    "README.md",
    "package.json",
    "src/contract.ts",
    "src/contract_schemas.ts",
    "src/element.ts",
    "src/element_attrs.ts",
    "src/failures.ts",
    "src/mod.ts",
    "src/react.ts",
    "src/sdk.ts",
    "src/sdk_mount.ts",
    "src/sdk_slot.ts",
    "src/sdk_types.ts",
    "src/sdk_url.ts",
    "src/solid.tsx",
    "src/svelte.ts",
    "src/vue.ts",
  ]
    .map((file) => `package/${file}`)
    .sort();
  assert.deepEqual(
    list,
    expected,
    "vendored embed files drifted from the SDK subset; regenerate from packages/embed",
  );
  const sdk = execFileSync("tar", ["-xzOf", tarball, "package/src/sdk.ts"], { encoding: "utf8" });
  assert.ok(sdk.includes("createJibeEmbed"), "vendored sdk.ts must export createJibeEmbed");
});
