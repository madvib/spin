import { test } from "bun:test";
import assert from "node:assert/strict";
import { withStartupTimeout } from "../playground/jibe-playground.tsx";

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
