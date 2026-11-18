/**
 * A dead class in an authored class site carries the edit that drops it.
 *
 * Rules say what is wrong in the vocabulary they own; the engine puts the
 * edit on the finding by reading the source offsets of the class site. Both
 * surfaces — a markup class attribute and a `s.Part`/`s.Slot` style bag —
 * must land on the same observable edit.
 */

import { test } from "bun:test";
import { deepStrictEqual } from "node:assert/strict";
import { applyFixes, lintFiles } from "@spinjs/diagnostics";
import { engineAnswers } from "@spinjs/preset";
import { designLanguages } from "@spinjs/theme";

const UNKNOWN = "zzz-parity-missing";
const answers = engineAnswers(Object.values(designLanguages));

/** The findings a staged source produces. */
async function findingsFor(file: string, code: string) {
  const report = await lintFiles(
    [file],
    { kind: "staged", documents: [{ path: file, text: code }] },
    { answers },
  );
  return report.findings;
}

test("an unknown class in an attribute drops itself and its trailing space", async () => {
  const code = `<div class="${UNKNOWN} gap-2">Hi</div>\n`;
  const findings = await findingsFor("/project/src/attribute.spin", code);
  deepStrictEqual(findings.length, 1);
  const fix = findings[0]?.fix;
  const at = code.indexOf(UNKNOWN);
  deepStrictEqual(fix, { range: [at, at + UNKNOWN.length + 1], text: "" });
  deepStrictEqual(applyFixes(code, [fix!]), {
    code: '<div class="gap-2">Hi</div>\n',
    applied: 1,
  });
});

test("an unknown class in a style bag drops itself and its trailing space", async () => {
  const code = `<button {...s.Trigger({ base: "${UNKNOWN} gap-2" })}>Go</button>\n`;
  const findings = await findingsFor("/project/src/bag.spin", code);
  deepStrictEqual(findings.length, 1);
  const fix = findings[0]?.fix;
  const at = code.indexOf(UNKNOWN);
  deepStrictEqual(fix, { range: [at, at + UNKNOWN.length + 1], text: "" });
  deepStrictEqual(applyFixes(code, [fix!]), {
    code: '<button {...s.Trigger({ base: "gap-2" })}>Go</button>\n',
    applied: 1,
  });
});
