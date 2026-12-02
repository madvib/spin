import { test } from "bun:test";
import assert, { deepStrictEqual } from "node:assert/strict";
import {
  clearAgentDraft,
  diffTokenPaths,
  noteAgentDraft,
  pendingAgentDrafts,
} from "./overlay-sync.ts";

test("diffTokenPaths names changed, added, and removed leaves", () => {
  const before = JSON.stringify({
    color: { primary: "#111111", secondary: "#222222" },
    spacing: { "4": "1rem" },
    dropped: true,
  });
  const after = JSON.stringify({
    color: { primary: "#c8102e", secondary: "#222222" },
    spacing: { "4": "1rem" },
    added: 1,
  });
  deepStrictEqual(diffTokenPaths(before, after), [
    { path: "added", before: "—", after: "1" },
    { path: "color.primary", before: '"#111111"', after: '"#c8102e"' },
    { path: "dropped", before: "true", after: "—" },
  ]);
});

test("diffTokenPaths yields nothing for identical or unparseable pairs", () => {
  const doc = JSON.stringify({ color: { primary: "#111111" } });
  deepStrictEqual(diffTokenPaths(doc, doc), []);
  deepStrictEqual(diffTokenPaths("{oops", doc), []);
  deepStrictEqual(diffTokenPaths(doc, "{oops"), []);
});

test("pending drafts hold until cleared, and repeat drafts do not duplicate", () => {
  const before = JSON.stringify({ color: { primary: "#111111" } });
  const draft = JSON.stringify({ color: { primary: "#c8102e" } });
  noteAgentDraft("local", before, before);
  assert.equal(pendingAgentDrafts()["local"], undefined);
  noteAgentDraft("local", before, draft);
  const first = pendingAgentDrafts()["local"];
  assert.ok(first !== undefined);
  deepStrictEqual(first.beforeText, before);
  deepStrictEqual(first.draftText, draft);
  deepStrictEqual(first.changes, [
    { path: "color.primary", before: '"#111111"', after: '"#c8102e"' },
  ]);
  noteAgentDraft("local", before, draft);
  assert.equal(pendingAgentDrafts()["local"], first);
  clearAgentDraft("local");
  assert.equal(pendingAgentDrafts()["local"], undefined);
  clearAgentDraft("local");
});
