import { readFile } from "node:fs/promises";
import { test } from "bun:test";
import { deepStrictEqual } from "node:assert/strict";
import {
  authoringStyles,
  authoringStyleTuple,
  renderAuthoringSkill,
} from "./authoring.ts";
import { describeRecipeCatalog } from "@spinjs/spinnaret";
import { designLanguages } from "@spinjs/theme";
import { PRIMITIVES } from "@spinjs/primitives/definitions";
/**
 * The primitives reference is generated from the catalog and the languages:
 * every primitive the definitions declare appears with its call, slots,
 * selections, and component tokens, and every `textStyle` value the themes
 * declare appears with its tuple. These tests hold the generation to that.
 */

const catalog = describeRecipeCatalog(
  designLanguages as unknown as Record<string, unknown>,
);

test("the reference walks every primitive the catalog declares", () => {
  const rendered = renderAuthoringSkill("");
  for (const primitive of catalog.primitives) {
    deepStrictEqual(
      rendered.includes(`### ${primitive.name}\n`),
      true,
      `the reference does not walk the ${primitive.name} primitive`,
    );
    const callName =
      PRIMITIVES.find((row) => row.name === primitive.name)?.exportName ??
      primitive.name;
    deepStrictEqual(
      rendered.includes(
        `\`${callName}()\` from \`<brand>-ui/primitives\``,
      ),
      true,
      `the reference does not name the ${primitive.name} call`,
    );
    for (const slot of primitive.slots ?? []) {
      deepStrictEqual(
        rendered.includes(`\`${slot}\``),
        true,
        `the reference does not name the ${primitive.name} slot ${slot}`,
      );
    }
    for (const variant of primitive.variants) {
      deepStrictEqual(
        rendered.includes(`\`${variant}\``),
        true,
        `the reference does not name the ${primitive.name} selection ${variant}`,
      );
    }
    for (const token of primitive.component) {
      deepStrictEqual(
        rendered.includes(`\`${token.path}\` (${token.type})`),
        true,
        `the reference does not name the ${primitive.name} token ${token.path}`,
      );
    }
  }
});

test("the reference walks every text style with its declared tuple", () => {
  const rendered = renderAuthoringSkill("");
  const styles = authoringStyles();
  deepStrictEqual(styles.length > 0, true);
  for (const name of styles) {
    deepStrictEqual(
      rendered.includes(`### "${name}"\n`),
      true,
      `the reference does not walk the "${name}" style`,
    );
    const tuple = authoringStyleTuple(name);
    deepStrictEqual(tuple !== undefined, true);
    for (const value of Object.values(tuple ?? {})) {
      deepStrictEqual(
        rendered.includes(value),
        true,
        `the reference does not carry the "${name}" tuple value ${value}`,
      );
    }
  }
});

test("the generation is deterministic", () => {
  deepStrictEqual(renderAuthoringSkill("anything"), renderAuthoringSkill("other"));
});

test("references/primitives.md on disk is the generated reference", async () => {
  const onDisk = await readFile(
    new URL("../../skill/references/primitives.md", import.meta.url),
    "utf8",
  );
  deepStrictEqual(onDisk, renderAuthoringSkill(""));
});
