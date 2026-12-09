/**
 * One-shot: freeze the string vocabulary before the preset deletes.
 *
 * Reads engineAnswers over the minimal language and serializes the
 * string sets the lint keeps judging residual strings against. Run
 * once, commit the output, delete this with the preset.
 */
import { writeFileSync } from "node:fs";
import { engineAnswers } from "@spinjs/preset";
import { designLanguages } from "@spinjs/theme";

const answers = engineAnswers([designLanguages.minimal]);
const families = answers.families.map((family) => ({
  id: family.id,
  ...(family.tier === undefined ? {} : { tier: family.tier }),
  utilities: [...family.utilities].sort(),
}));
const variants = [...answers.primitives.variants].sort();
const out = `/**
 * The string vocabulary, frozen at the preset's deletion.
 *
 * TOMBSTONE DATA — do not extend. The string world is gone; these sets
 * exist so closed-vocabulary and the build gate keep judging the residual
 * strings (teaching specimens, consumer scaffolds) that outlive it.
 * Derived from the minimal language, which every theme extends — with one
 * documented gap: a project's OWN added scale steps and colors are unknown
 * here, so a legacy string spending them misreports as unknown. The remedy
 * is the migration itself (typed calls read the project theme live), so a
 * misreport still points the right way.
 */
import type { TokenZone } from "@spinjs/theme";

export interface FrozenFamily {
  readonly id: string;
  readonly tier?: TokenZone;
  readonly utilities: readonly string[];
}

export const FROZEN_FAMILIES: readonly FrozenFamily[] = ${JSON.stringify(families, null, 2)};

export const FROZEN_VARIANTS: readonly string[] = ${JSON.stringify(variants, null, 2)};
`;
writeFileSync(
  new URL("../packages/diagnostics/src/frozen-vocabulary.ts", import.meta.url),
  out,
);
console.log(`${families.length} families, ${variants.length} variants frozen.`);
