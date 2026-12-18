/** Font catalogue over RPC: filtered listing plus pinned face resolution. */

import { oc } from "@orpc/contract";
import * as v from "valibot";
import { implement } from "@orpc/server";
import { managedFontSchema } from "@spinjs/theme/base";
import { loadFontCatalogue, resolveFontFace } from "../project/fonts.ts";

const CATALOG_LIMIT = 40;

/** The catalogue's own shape, as much of it as is used. */
const CatalogFont = v.object({
  id: v.string(),
  family: v.string(),
  subsets: v.array(v.string()),
  weights: v.array(v.number()),
  styles: v.array(v.string()),
  variable: v.boolean(),
  category: v.string(),
});

const CatalogOutput = v.object({
  fonts: v.array(CatalogFont),
  error: v.nullable(v.string()),
});

const FaceInput = v.object({
  id: v.pipe(v.string(), v.nonEmpty("a font id is required")),
  weight: v.optional(v.number()),
  style: v.optional(v.string()),
  subset: v.optional(v.string()),
  display: v.optional(v.picklist(["auto", "block", "swap", "fallback", "optional"])),
});

const FaceOutput = v.object({
  face: v.nullable(managedFontSchema),
  error: v.nullable(v.string()),
});

export const fontsContract = oc.tag("fonts").router({
  fonts: {
    catalog: oc
      .input(v.object({ query: v.optional(v.string()) }))
      .output(CatalogOutput)
      .route({
        method: "POST",
        path: "/fonts/catalog",
        summary: "The fontsource catalogue, filtered by name, with an outage error state",
      }),
    face: oc
      .input(FaceInput)
      .output(FaceOutput)
      .route({
        method: "POST",
        path: "/fonts/face",
        summary: "Resolve one catalogue face to pinned source metadata and a verified cached file",
      }),
  },
});

const os = implement(fontsContract);

export const fontsRouter = os.router({
  fonts: {
    catalog: os.fonts.catalog.handler(async ({ input }) => {
      const result = await loadFontCatalogue();
      if (result.error !== null) return { fonts: [], error: result.error };
      const needle = input.query?.trim().toLowerCase() ?? "";
      const matching = needle === ""
        ? result.entries
        : result.entries.filter((font) =>
          font.id.toLowerCase().includes(needle) ||
          font.family.toLowerCase().includes(needle)
        );
      return {
        fonts: matching.slice(0, CATALOG_LIMIT).map((font) => ({
          id: font.id,
          family: font.family,
          subsets: [...font.subsets],
          weights: [...font.weights],
          styles: [...font.styles],
          variable: font.variable,
          category: font.category,
        })),
        error: null,
      };
    }),
    face: os.fonts.face.handler(async ({ input }) => {
      try {
        const face = await resolveFontFace({
          id: input.id,
          ...(input.weight === undefined ? {} : { weight: input.weight }),
          ...(input.style === undefined ? {} : { style: input.style }),
          ...(input.subset === undefined ? {} : { subset: input.subset }),
          ...(input.display === undefined ? {} : { display: input.display }),
        });
        return { face, error: null };
      } catch (error) {
        return {
          face: null,
          error: error instanceof Error ? error.message : String(error),
        };
      }
    }),
  },
});
