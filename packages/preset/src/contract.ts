/**
 * @spinjs/preset procedures — the read-model for the utility layer.
 *
 * Catalog description is pure and derivable from a theme, which is exactly
 * what a procedure is for: text in, JSON out, no build context. Every caller
 * that wants to know what utilities a theme can produce asks the same
 * question and gets the same answer — the studio's utility reference, the lint
 * plugin's vocabulary, and an MCP client listing what is available.
 *
 * The factory itself is not here. `spinPreset()` returns live UnoCSS objects
 * that execute inside a bundler, and nothing serialises them.
 */

import { oc } from "@orpc/contract";
import * as v from "valibot";
import { implement } from "@orpc/server";
import { SAMPLES } from "./organization.ts";
import { describeRecipeCatalog } from "@spinjs/spinnaret/catalog";
import { propsFor, RECIPE_SECTIONS } from "@spinjs/spinnaret/organization";
import { parseTokens } from "@spinjs/theme";
import type { ParseResult } from "@spinjs/theme";

const ThemeText = v.pipe(
  v.string(),
  v.description("A DTCG theme document as JSON text."),
);

/**
 * The recipe props grouped by reader intent: the sections an MCP client
 * explains the surface through. The membership is joined here, so a caller
 * never re-derives which props a section holds. Same JSON as the utility
 * organization this replaces — members are prop names now, not classes.
 */
export const organization = oc
  .input(v.object({ text: ThemeText }))
  .output(
    v.object({
      error: v.nullable(v.string()),
      sections: v.array(
        v.object({
          id: v.string(),
          title: v.string(),
          blurb: v.string(),
          sample: v.nullable(v.picklist(SAMPLES)),
          utilities: v.array(v.string()),
        }),
      ),
    }),
  )
  .route({
    method: "POST",
    path: "/preset/organization",
    summary: "List utilities grouped by reader intent",
  });

export const presetContract = {
  preset: {
    organization,
  },
};

const os = implement(presetContract);

const organizationHandler = os.preset.organization.handler(({ input }) => {
  const parsed: ParseResult = parseTokens(input.text);
  if (!parsed.ok) return { error: parsed.error, sections: [] };
  // Valid JSON: parseTokens just parsed this same text.
  const catalog = describeRecipeCatalog({ theme: JSON.parse(input.text) });
  return {
    error: null,
    sections: RECIPE_SECTIONS.map((section) => ({
      id: section.id,
      title: section.title,
      blurb: section.blurb,
      // The catalog names demo kinds freely; the contract holds the closed
      // set, so a kind that stops existing renders nothing, not garbage.
      sample: SAMPLES.find((kind) => kind === section.sample) ?? null,
      utilities: propsFor(section, catalog.families),
    })),
  };
});

export const presetRouter = os.router({
  preset: {
    organization: organizationHandler,
  },
});
