/** Composable palette and spacing facets layered via data-palette and data-spacing. */

import type { DesignLanguageName } from "../languages/index.ts";
import type { ThemeDocument } from "../pipeline/types.ts";
import acidPaletteDoc from "./acid.palette.json" with { type: "json" };
import auroraPaletteDoc from "./aurora.palette.json" with { type: "json" };
import bauhausPaletteDoc from "./bauhaus.palette.json" with { type: "json" };
import botanicalPaletteDoc from "./botanical.palette.json" with { type: "json" };
import catppuccinPaletteDoc from "./catppuccin.palette.json" with { type: "json" };
import ceramicPaletteDoc from "./ceramic.palette.json" with { type: "json" };
import compactSpacingDoc from "./compact.spacing.json" with { type: "json" };
import eucalyptusPaletteDoc from "./eucalyptus.palette.json" with { type: "json" };
import graphitePaletteDoc from "./graphite.palette.json" with { type: "json" };
import nordicPaletteDoc from "./nordic.palette.json" with { type: "json" };
import ochrePaletteDoc from "./ochre.palette.json" with { type: "json" };
import risographPaletteDoc from "./risograph.palette.json" with { type: "json" };
import rosewaterPaletteDoc from "./rosewater.palette.json" with { type: "json" };
import spaciousSpacingDoc from "./spacious.spacing.json" with { type: "json" };
import terracottaPaletteDoc from "./terracotta.palette.json" with { type: "json" };
import vaporPaletteDoc from "./vapor.palette.json" with { type: "json" };

const paletteDocs = [
  ["acid", acidPaletteDoc],
  ["aurora", auroraPaletteDoc],
  ["bauhaus", bauhausPaletteDoc],
  ["botanical", botanicalPaletteDoc],
  ["catppuccin", catppuccinPaletteDoc],
  ["ceramic", ceramicPaletteDoc],
  ["eucalyptus", eucalyptusPaletteDoc],
  ["graphite", graphitePaletteDoc],
  ["nordic", nordicPaletteDoc],
  ["ochre", ochrePaletteDoc],
  ["risograph", risographPaletteDoc],
  ["rosewater", rosewaterPaletteDoc],
  ["terracotta", terracottaPaletteDoc],
  ["vapor", vaporPaletteDoc],
] as const;

type PaletteId = (typeof paletteDocs)[number][0];

const paletteById = Object.fromEntries(
  paletteDocs.map(([id, doc]) => [id, doc as ThemeDocument]),
) as Record<PaletteId, ThemeDocument>;

export const auroraPalette = paletteById.aurora;
export const bauhausPalette = paletteById.bauhaus;
export const botanicalPalette = paletteById.botanical;
export const catppuccinPalette = paletteById.catppuccin;
export const ceramicPalette = paletteById.ceramic;
export const eucalyptusPalette = paletteById.eucalyptus;
export const graphitePalette = paletteById.graphite;
export const nordicPalette = paletteById.nordic;
export const ochrePalette = paletteById.ochre;
export const risographPalette = paletteById.risograph;
export const rosewaterPalette = paletteById.rosewater;
export const terracottaPalette = paletteById.terracotta;

const spacingDocs = [
  ["compact", compactSpacingDoc],
  ["spacious", spaciousSpacingDoc],
] as const;

const spacingById = Object.fromEntries(
  spacingDocs.map(([id, doc]) => [id, doc as ThemeDocument]),
) as Record<(typeof spacingDocs)[number][0], ThemeDocument>;

export const compactSpacing = spacingById.compact;
export const spaciousSpacing = spacingById.spacious;

export interface LanguagePaletteOption {
  readonly id: string;
  readonly label: string;
  readonly document: ThemeDocument;
}

export const languageDefaultPaletteLabels: Readonly<Record<DesignLanguageName, string>> = {
  editorial: "Crimson",
  minimal: "Cobalt",
  neobrutalist: "Vermilion",
  material: "Indigo",
  neumorphic: "Aluminum",
  glassmorphic: "Iris",
  cyberpunk: "Neon",
};

const languagePaletteIds = {
  editorial: ["terracotta", "botanical"],
  minimal: ["graphite", "catppuccin"],
  neobrutalist: ["bauhaus", "risograph"],
  material: ["eucalyptus", "ochre"],
  neumorphic: ["ceramic", "nordic"],
  glassmorphic: ["aurora", "rosewater"],
  cyberpunk: ["vapor", "acid"],
} as const satisfies Record<DesignLanguageName, readonly PaletteId[]>;

export const languagePalettes: Readonly<
  Record<DesignLanguageName, readonly LanguagePaletteOption[]>
> = Object.fromEntries(
  Object.entries(languagePaletteIds).map(([name, ids]) => [
    name,
    ids.map((id) => ({
      id,
      label: id.charAt(0).toUpperCase() + id.slice(1),
      document: paletteById[id],
    })),
  ]),
) as unknown as Readonly<
  Record<DesignLanguageName, readonly LanguagePaletteOption[]>
>;

const demoPaletteIds = [
  "aurora",
  "bauhaus",
  "botanical",
  "catppuccin",
  "ceramic",
  "eucalyptus",
  "graphite",
  "nordic",
  "ochre",
  "risograph",
  "rosewater",
  "terracotta",
] as const satisfies readonly PaletteId[];

export const demoPalettes: Readonly<Record<string, ThemeDocument>> = Object.fromEntries(
  demoPaletteIds.map((id) => [id, paletteById[id]]),
) as Readonly<Record<string, ThemeDocument>>;

export const demoSpacings: Readonly<Record<string, ThemeDocument>> = spacingById;
