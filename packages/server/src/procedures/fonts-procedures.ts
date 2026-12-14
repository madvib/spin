/** Font catalogue over RPC: filtered by name, fetched once per host. */

import { oc } from "@orpc/contract";
import * as v from "valibot";
import { implement } from "@orpc/server";

const FONT_CATALOG_URL = "https://api.fontsource.org/v1/fonts";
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

export const fontsContract = oc.tag("fonts").router({
  fonts: {
    catalog: oc
      .input(v.object({ query: v.optional(v.string()) }))
      .output(v.array(CatalogFont))
      .route({
        method: "POST",
        path: "/fonts/catalog",
        summary: "The fontsource catalogue, filtered by name",
      }),
  },
});

/** The catalogue, fetched once and remembered for this host's lifetime. */
let cached: readonly FontEntry[] | undefined;

interface FontEntry {
  readonly id: string;
  readonly family: string;
  readonly subsets: readonly string[];
  readonly weights: readonly number[];
  readonly styles: readonly string[];
  readonly variable: boolean;
  readonly category: string;
}

async function catalog(): Promise<readonly FontEntry[]> {
  if (cached !== undefined) return cached;
  try {
    const response = await fetch(FONT_CATALOG_URL);
    if (!response.ok) return [];
    const parsed: unknown = await response.json();
    if (!Array.isArray(parsed)) return [];
    cached = parsed as FontEntry[];
    return cached;
  } catch {
    // Unreachable or unhappy: an empty list, never a throw out of the handler.
    return [];
  }
}

const os = implement(fontsContract);

export const fontsRouter = os.router({
  fonts: {
    catalog: os.fonts.catalog.handler(async ({ input }) => {
      const needle = input.query?.trim().toLowerCase() ?? "";
      const all = await catalog();
      const matching = needle === ""
        ? all
        : all.filter((font) =>
          font.id.toLowerCase().includes(needle) ||
          font.family.toLowerCase().includes(needle)
        );
      return matching.slice(0, CATALOG_LIMIT).map((font) => ({
        id: font.id,
        family: font.family,
        subsets: [...font.subsets],
        weights: [...font.weights],
        styles: [...font.styles],
        variable: font.variable,
        category: font.category,
      }));
    }),
  },
});
