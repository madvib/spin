/** @spinjs/theme/base — the document defaults and fonts a theme contributes. */

import { documentDefaults } from "./css.ts";
import { fontFaces, readFonts, type FontFaceOptions, type ManagedFontDeclaration } from "./fonts.ts";

export { documentDefaults } from "./css.ts";
export {
  fontFaces,
  fontIntegrityDigestHex,
  isManagedFont,
  managedFontKey,
  managedFontPlaceholder,
  managedFontSchema,
  readFonts,
  replaceManagedFontUrls,
} from "./fonts.ts";
export type {
  FontDeclaration,
  FontDisplay,
  FontFaceOptions,
  FontResult,
  ManagedFontDeclaration,
  ManagedFontSource,
  RawFontDeclaration,
} from "./fonts.ts";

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

export interface BasePreflightOptions {
  readonly fontUrl?: (font: ManagedFontDeclaration) => string | undefined;
}

/** The theme's document layers. Font declarations live in `$extensions`. */
export function basePreflights(
  doc: Record<string, unknown>,
  options: BasePreflightOptions = {},
): PreflightProvider[] {
  const faceOptions: FontFaceOptions =
    options.fontUrl === undefined ? {} : { url: options.fontUrl };
  return [
    {
      name: "theme/document-defaults",
      order: -90,
      getCSS: () => documentDefaults(),
    },
    {
      name: "theme/fonts",
      order: -90,
      getCSS: () => fontFaces(readFonts(doc), faceOptions),
    },
  ];
}
