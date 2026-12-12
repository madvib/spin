/**
 * The organization procedure — the read-model for the recipe layer.
 *
 * Catalog description is pure and derivable from a theme, which is exactly
 * what a procedure is for: text in, JSON out, no build context. Every caller
 * that wants to know what a theme can produce asks the same question and
 * gets the same answer — the studio's utility reference and an MCP client
 * listing what is available.
 */

import { oc } from "@orpc/contract";
import * as v from "valibot";
import { implement } from "@orpc/server";
import { describeRecipeCatalog } from "@spinjs/spinnaret/catalog";
import { propsFor, RECIPE_SECTIONS } from "@spinjs/spinnaret/organization";
import { parseTokens, resolveTheme, themeModes } from "@spinjs/theme";
import type { ParseResult } from "@spinjs/theme";

/** Token groups whose resolved values an author actually spends. */
const TOKEN_GROUPS: readonly string[] = [
  "color.",
  "spacing.",
  "radius.",
  "shadow.",
  "font.size.",
  "font.family.",
  "breakpoint.",
  "motion.duration.",
  "border.width",
];

function tokenDigest(text: string): { path: string; light: string; dark: string | null }[] {
  const light = resolveTheme(text, "light").values;
  const servesDark = themeModes(JSON.parse(text) as Record<string, unknown>).includes("dark");
  const dark = servesDark ? resolveTheme(text, "dark").values : null;
  const out: { path: string; light: string; dark: string | null }[] = [];
  for (const [path, value] of Object.entries(light)) {
    if (!TOKEN_GROUPS.some((group) => path.startsWith(group))) continue;
    if (typeof value !== "string" && typeof value !== "number") continue;
    const darkValue = dark?.[path];
    out.push({
      path,
      light: String(value),
      dark: typeof darkValue === "string" || typeof darkValue === "number" ? String(darkValue) : null,
    });
  }
  out.sort((a, b) => (a.path < b.path ? -1 : 1));
  return out;
}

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
          sample: v.nullable(v.picklist(["box", "swatch", "text", "stack"])),
          utilities: v.array(v.string()),
        }),
      ),
      tokens: v.array(
        v.object({
          path: v.string(),
          light: v.string(),
          dark: v.nullable(v.string()),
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
  if (!parsed.ok) return { error: parsed.error, sections: [], tokens: [] };
  // Valid JSON: parseTokens just parsed this same text.
  const catalog = describeRecipeCatalog({ theme: JSON.parse(input.text) });
  return {
    error: null,
    tokens: tokenDigest(input.text),
    sections: RECIPE_SECTIONS.map((section) => ({
      id: section.id,
      title: section.title,
      blurb: section.blurb,
      // The catalog names demo kinds freely; the contract holds the closed
      // set, so a kind that stops existing renders nothing, not garbage.
      sample: (["box", "swatch", "text", "stack"] as const).find((kind) => kind === section.sample) ?? null,
      utilities: propsFor(section, catalog.families),
    })),
  };
});

export const presetRouter = os.router({
  preset: {
    organization: organizationHandler,
  },
});
