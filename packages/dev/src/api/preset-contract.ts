/** Organization procedure. Invariant: pure theme text in, sections/tokens out. */

import { oc } from "@orpc/contract";
import * as v from "valibot";
import { implement } from "@orpc/server";
import { describeRecipeCatalog } from "@spinjs/spinnaret/catalog";
import { RECIPE_CALL_CONTROLS, propsFor, RECIPE_SECTIONS } from "@spinjs/spinnaret/organization";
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

const SAMPLE_KINDS = ["box", "swatch", "text", "stack"] as const;

function tokenDigest(
  document: Record<string, unknown>,
): { path: string; light: string; dark: string | null }[] {
  const light = resolveTheme(document, "light").values;
  const servesDark = themeModes(document).includes("dark");
  const dark = servesDark ? resolveTheme(document, "dark").values : null;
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
  out.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
  return out;
}

const ThemeText = v.pipe(
  v.string(),
  v.description("A DTCG theme document as JSON text."),
);

/** Sections and their member props, joined here so callers never re-derive membership. */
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
          sample: v.nullable(v.picklist(SAMPLE_KINDS)),
          utilities: v.array(v.string()),
          controls: v.array(v.string()),
        }),
      ),
      controls: v.array(v.string()),
      states: v.array(v.string()),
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
  if (!parsed.ok) {
    return { error: parsed.error, sections: [], controls: [], states: [], tokens: [] };
  }
  // parseTokens succeeded, so this text is valid JSON.
  const document = JSON.parse(input.text) as Record<string, unknown>;
  const catalog = describeRecipeCatalog({ theme: document });
  return {
    error: null,
    tokens: tokenDigest(document),
    sections: RECIPE_SECTIONS.map((section) => ({
      id: section.id,
      title: section.title,
      blurb: section.blurb,
      // Closed set: a catalog kind outside it renders nothing, not garbage.
      sample: SAMPLE_KINDS.find((kind) => kind === section.sample) ?? null,
      utilities: propsFor(section, catalog.families),
      controls: [...(section.controls ?? [])],
    })),
    controls: [...RECIPE_CALL_CONTROLS],
    states: catalog.states,
  };
});

export const presetRouter = os.router({
  preset: {
    organization: organizationHandler,
  },
});
