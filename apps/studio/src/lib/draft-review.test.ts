import { test } from "bun:test";
import { deepStrictEqual, match } from "node:assert/strict";
import { pendingDraftSaveProblem, rejectDraftText } from "./draft-review.ts";

const BEFORE = JSON.stringify(
  {
    color: { primary: { $value: "#111111" }, secondary: { $value: "#222222" } },
  },
  null,
  2,
);

test("pending drafts direct an ordinary save to review", () => {
  match(
    pendingDraftSaveProblem("sample"),
    /sample.*pending agent draft.*Approve & Save.*Reject/,
  );
});

test("rejecting an untouched draft restores the pre-draft text exactly", () => {
  const draft = BEFORE.replace("#111111", "#c8102e") + "\n";
  deepStrictEqual(rejectDraftText(BEFORE + "\n", draft, draft), BEFORE + "\n");
});

test("rejecting a draft preserves manual edits made after it arrived", () => {
  const base = { color: { primary: { $value: "#111111" }, secondary: { $value: "#222222" } } };
  const draftDoc = { color: { primary: { $value: "#c8102e" }, secondary: { $value: "#222222" } } };
  const edited = {
    color: {
      primary: { $value: "#c8102e" },
      secondary: { $value: "#333333" },
      added: { $value: "#444444" },
    },
  };
  const result = JSON.parse(
    rejectDraftText(JSON.stringify(base), JSON.stringify(draftDoc), JSON.stringify(edited)),
  ) as { color: { primary: { $value: string }; secondary: { $value: string }; added: { $value: string } } };
  deepStrictEqual(result.color.primary.$value, "#111111");
  deepStrictEqual(result.color.secondary.$value, "#333333");
  deepStrictEqual(result.color.added.$value, "#444444");
});

test("a manual edit at the same token survives rejection over the draft value", () => {
  const draft = BEFORE.replace("#111111", "#c8102e") + "\n";
  const edited = draft.replace("#c8102e", "#0f766e");
  const result = JSON.parse(rejectDraftText(BEFORE + "\n", draft, edited)) as {
    color: { primary: { $value: string } };
  };
  deepStrictEqual(result.color.primary.$value, "#0f766e");
});

test("unparseable drafts fall back to the pre-draft text", () => {
  deepStrictEqual(rejectDraftText(BEFORE, "{oops", "{}"), BEFORE);
});
