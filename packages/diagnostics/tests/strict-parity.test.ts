/**
 * One class, two kinds of class site, three surfaces that must see it.
 *
 * The shared reader names the sites, the build gate fails on dead classes,
 * and the closed-vocabulary rule reports them. A class that disappears from
 * any one of the three is a bug in that surface, or in the reader they share.
 */

import { test } from "bun:test";
import { deepStrictEqual, ok } from "node:assert/strict";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  checkClosedVocabulary,
  classSitesOf,
  factsFor,
  type ClassFacts,
  type ClassSite,
  lintFiles,
} from "@spinjs/diagnostics";
import { analyzeStrictClasses } from "../../build/src/strict-classes.ts";
import { recipeAnswers } from "../src/recipe-answers.ts";
import { designLanguages } from "@spinjs/theme";

const UNKNOWN = "zzz-parity-missing";
const ATTRIBUTE_FILE = "src/attribute.spin";
const BAG_FILE = "src/bag.spin";
const ATTRIBUTE = `<div class="${UNKNOWN}"></div>\n`;
const BAG = `<button {...s.Trigger({ base: "${UNKNOWN}" })}>Go</button>\n`;
const FILES = new Map([
  [`/project/${ATTRIBUTE_FILE}`, ATTRIBUTE],
  [`/project/${BAG_FILE}`, BAG],
]);

const documents = Object.values(designLanguages);
const facts = factsFor(documents, recipeAnswers(documents));

/** The element facts a rule reads for one authored site. */
function worn(site: ClassSite): ClassFacts {
  return {
    tag: "div",
    classes: [...site.classes],
    position: { line: site.line, column: site.column },
  };
}

test("the reader, the build gate, and the closed vocabulary agree on both sites", async () => {
  for (const [file, code, kind] of [
    [ATTRIBUTE_FILE, ATTRIBUTE, "attribute"],
    [BAG_FILE, BAG, "bag"],
  ] as const) {
    const site = classSitesOf(file, code).find((candidate) => candidate.classes.includes(UNKNOWN));
    ok(site !== undefined, `the shared reader sees ${UNKNOWN} in ${file}`);
    if (site === undefined) continue;
    ok(site.kind === kind, `${file} carries a ${kind} site for ${UNKNOWN}`);
    ok(
      checkClosedVocabulary(facts, worn(site)).some((finding) => finding.data["cls"] === UNKNOWN),
      `the lint rule reports ${UNKNOWN} from the ${kind} site`,
    );
  }

  // Separate files keep the gate's per-file deduplication from hiding a site.
  const { dead } = await analyzeStrictClasses({
    files: FILES,
    matched: new Set(),
    themes: Object.fromEntries(documents.map((document, index) => [`t${index}`, document])),
    root: "/project",
  });
  for (const file of [ATTRIBUTE_FILE, BAG_FILE]) {
    ok(
      dead.some((entry) => entry.cls === UNKNOWN && entry.file === file),
      `the build gate reports ${UNKNOWN} from ${file}`,
    );
  }
});

test("the project lint and build accept state markers and report an unknown class", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-marker-parity-"));
  try {
    await mkdir(join(root, "spin", "local"), { recursive: true });
    await writeFile(join(root, "spin", "local", "tokens.json"), JSON.stringify(designLanguages.minimal));
    const file = join(root, "page.html");
    const source = '<div class="group peer zzz-parity-missing">Hello</div>';
    await writeFile(file, source);
    const report = await lintFiles([file], undefined, { rules: ["closed-vocabulary"] });
    deepStrictEqual(report.findings.map((finding) => finding.messageId), ["unknown"]);
    ok(report.findings[0]?.message.includes(UNKNOWN));
    const { dead } = await analyzeStrictClasses({
      files: new Map([[file, source]]),
      matched: new Set(),
      themes: { local: designLanguages.minimal },
      root,
    });
    deepStrictEqual(dead.map((entry) => entry.cls), [UNKNOWN]);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
