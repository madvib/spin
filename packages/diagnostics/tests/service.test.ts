import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { test } from "bun:test";
import assert, { deepStrictEqual } from "node:assert/strict";
import { join, relative } from "node:path";
import type { RenderedFinding, RenderedHarness } from "../src/check.ts";
import type { TextEdit } from "../src/core.ts";
import { applyFixes } from "../src/engine.ts";
import { check, lint } from "../src/service.ts";

/**
 * The service, on its own.
 *
 * The service is the package's front door: the rules over a path, and the
 * rendered checks over a running app. What matters here is that the
 * service answers for WHAT IT WAS ASKED ABOUT — the disk or the text a
 * caller holds — and that it never writes: the finding carries the edit,
 * and the caller applies it.
 */

/** A file with something to report. */
const DIRTY = `export const App = () => <span className="not-a-class" />;
`;

/** The same file, with nothing to report. */
const CLEAN = `export const App = () => <span className="flex gap-2" />;
`;

test("the lint reads the disk when it is given nothing else", async () => {
  const directory = await mkdtemp(join(tmpdir(), "spin-"));
  try {
    const file = `${directory}/app.tsx`;
    await writeFile(file, DIRTY);
    const { findings } = await lint(file);
    deepStrictEqual(findings.map((finding) => finding.ruleId), [
      "spin/closed-vocabulary",
    ]);
    deepStrictEqual(findings.map((finding) => finding.file), [file]);
  } finally {
    await rm(directory, { recursive: true });
  }
});

test("a staged document is read instead of the file on disk", async () => {
  // The studio's panel reports on what the editor holds; the editor's
  // linter reports on what is saved. So the same file, staged with
  // different text, gives different findings.
  const directory = await mkdtemp(join(tmpdir(), "spin-"));
  try {
    const file = `${directory}/app.tsx`;
    await writeFile(file, DIRTY);

    const staged = await lint(file, {
      kind: "staged",
      documents: [{ path: file, text: CLEAN }],
    });
    deepStrictEqual(staged.findings, []);

    const saved = await lint(file);
    deepStrictEqual(saved.findings.map((finding) => finding.messageId), [
      "unknown",
    ]);
  } finally {
    await rm(directory, { recursive: true });
  }
});

test("a staged document is found by the path it resolves to", async () => {
  // The caller may hand a path absolute or relative; the lint compares the
  // paths as they resolve, so either is understood.
  const directory = await mkdtemp(join(tmpdir(), "spin-"));
  try {
    const file = `${directory}/app.tsx`;
    await writeFile(file, CLEAN);
    const staged = await lint(file, {
      kind: "staged",
      documents: [{ path: relative(process.cwd(), file), text: DIRTY }],
    });
    deepStrictEqual(staged.findings.map((finding) => finding.messageId), [
      "unknown",
    ]);
  } finally {
    await rm(directory, { recursive: true });
  }
});

test("the findings carry the edit that settles them", async () => {
  // The service does not write: the decision about what to change belongs
  // to the core, and the change belongs to whoever holds the file. So the
  // edit the finding carries is the one that drops the class.
  const directory = await mkdtemp(join(tmpdir(), "spin-"));
  try {
    const FIXABLE = `export const App = () => <button className="rounded-md" />;\n`;
    const file = `${directory}/app.tsx`;
    await writeFile(file, FIXABLE);
    const { findings } = await lint(file);
    const fix = findings[0]?.fix;
    deepStrictEqual(fix === undefined, false);
    deepStrictEqual(
      applyFixes(FIXABLE, [fix as TextEdit]).code,
      `export const App = () => <button />;\n`,
    );
  } finally {
    await rm(directory, { recursive: true });
  }
});

test("the check answers with what the harness found", async () => {
  // The checks are the harness's: the service calls it and reads back what
  // it measured. It never looks at a page itself.
  const found: RenderedFinding[] = [{
    route: "/components/button",
    theme: "default",
    mode: "base",
    check: "contrast",
    subject: 'button "Save"',
    detail: "3.90:1 — #333 on #fff",
    state: "rest",
  }];
  const harness: RenderedHarness = {
    run: (url: string) =>
      Promise.resolve({
        findings: url === "http://localhost:5173" ? found : [],
        code: url === "http://localhost:5173" ? 1 : 0,
      }),
  };

  const report = await check("http://localhost:5173", harness);
  deepStrictEqual(report.findings, found);
  deepStrictEqual(report.failed, ["contrast"]);
  deepStrictEqual(report.code, 1);

  const quiet = await check("http://localhost:5174", harness);
  deepStrictEqual(quiet.findings, []);
  deepStrictEqual(quiet.failed, []);
  deepStrictEqual(quiet.code, 0);
});

test("a broken composed theme is reported gate by gate", async () => {
  // A composed document handed to the lint owes the full contract: a
  // document that fails the battery lands as `spin/theme-*` findings.
  // Brand layers are fragments and owe nothing; a composed document owes
  // everything.
  const { writeFile } = await import("node:fs/promises");
  const { designLanguages } = await import("@spinjs/theme");
  const directory = await mkdtemp(join(tmpdir(), "spin-"));
  try {
    const doc = structuredClone(designLanguages.minimal) as unknown as Record<string, unknown>;
    const spacing = doc["spacing"] as Record<string, unknown>;
    spacing["4"] = { $type: "dimension", $value: "0.125rem" };
    const file = join(directory, "acme.json");
    await writeFile(file, JSON.stringify(doc, null, 2));
    const report = await lint(file);
    const themed = report.findings.filter((finding) => finding.ruleId.startsWith("spin/theme-"));
    assert(themed.length > 0, "expected a spin/theme-* finding");
    const scales = themed.find((finding) => finding.ruleId === "spin/theme-scales");
    assert(scales !== undefined, `no scales finding: ${JSON.stringify(themed)}`);
    deepStrictEqual(scales.severity, "error");
    deepStrictEqual(scales.messageId, "scales");
    assert(scales.message.includes("spacing.4"), `message names the token: ${scales.message}`);
    assert(scales.line >= 1 && scales.column >= 1, "1-based location");
  } finally {
    await rm(directory, { recursive: true });
  }
});

test("spin file spread style configs validate closed vocabulary and unpaired ink without false positives on domain args", async () => {
  const directory = await mkdtemp(join(tmpdir(), "spin-"));
  try {
    const file = join(directory, "select.spin");
    await writeFile(file, "<button>Pick</button>\n");
    const dirty = await lint(file, {
      kind: "staged",
      documents: [
        {
          path: file,
          text: `<button {...s.Trigger({ base: "button-bare flex", open: "bg-bogus-500", disabled: "bg-primary text-on-secondary" })}>Pick</button>\n`,
        },
      ],
    });
    assert(
      dirty.findings.some((f) => f.ruleId === "spin/closed-vocabulary" && f.message.includes("bg-bogus-500")),
      `expected closed-vocabulary finding for bg-bogus-500, got ${JSON.stringify(dirty.findings)}`,
    );
    assert(
      dirty.findings.some((f) => f.ruleId === "spin/no-unpaired-ink"),
      `expected no-unpaired-ink finding for open/disabled bg-primary, got ${JSON.stringify(dirty.findings)}`,
    );

    const clean = await lint(file, {
      kind: "staged",
      documents: [
        {
          path: file,
          text: `<button {...s.ClearTrigger("Clear signature", { base: "button-bare flex", open: "bg-primary text-on-primary" })}>Clear</button>\n`,
        },
      ],
    });
    deepStrictEqual(clean.findings, []);
  } finally {
    await rm(directory, { recursive: true });
  }
});
