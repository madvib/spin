/**
 * One class, two kinds of class site, three surfaces that must see it.
 *
 * The shared reader names the sites, the build gate fails on dead classes,
 * and the closed-vocabulary rule reports them. A class that disappears from
 * any one of the three is a bug in that surface, or in the reader they share.
 */

import { test } from "bun:test";
import { ok } from "node:assert/strict";
import {
  checkClosedVocabulary,
  classSitesOf,
  factsFor,
  type ClassFacts,
  type ClassSite,
} from "@spinjs/diagnostics";
import { analyzeStrictClasses } from "../../build/src/strict-classes.ts";
import { engineAnswers } from "@spinjs/preset";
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
const facts = factsFor(documents, engineAnswers(documents));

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
