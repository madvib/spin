/** @spinjs/theme/base — the document defaults and fonts a theme contributes. */

import { documentDefaults } from "./css.ts";
import { fontFaces, readFonts } from "./fonts.ts";

export { documentDefaults } from "./css.ts";
export { fontFaces, readFonts } from "./fonts.ts";
export type { FontDeclaration, FontResult } from "./fonts.ts";

/**
 * One CSS layer a module contributes. Lower `order` emits first; utilities
 * are 0, so anything below loses to them. No `requires`: the cascade
 * arbitrates overlaps.
 */
export interface PreflightProvider {
  /** Module-scoped name, used for ordering ties and identification. */
  readonly name: string;
  /** Lower numbers emit first. Utilities are 0; theme is -90. */
  readonly order: number;
  getCSS(): string;
}

/** The theme's document layers. Font declarations live in `$extensions`. */
export function basePreflights(
  doc: Record<string, unknown>,
): PreflightProvider[] {
  return [
    {
      name: "theme/document-defaults",
      order: -90,
      getCSS: () => documentDefaults(),
    },
    {
      name: "theme/fonts",
      order: -90,
      getCSS: () => fontFaces(readFonts(doc)),
    },
  ];
}
