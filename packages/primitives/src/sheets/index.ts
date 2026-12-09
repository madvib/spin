import { PRIMITIVE_SHEET_CSS } from "./sheets.ts";

/** One primitive's shipped stylesheet, as the project-copy feature reads it. */
export interface PrimitiveStyleSource {
  readonly root: string;
  readonly css: string;
  /** Custom properties the consumer (not the theme) provides, `--`-prefixed. */
  readonly consumerVars?: readonly string[];
  /** Explicit trigger tokens when selectors must attach to fixed tag triggers. */
  readonly triggers?: readonly string[];
}

const CONSUMER_VARS: Partial<Record<keyof typeof PRIMITIVE_SHEET_CSS, readonly string[]>> = {
  range: ["--range-progress"],
  swatch: ["--swatch"],
};

// Trial: prefixed variant tokens are unique per root, so no sheet needs tag
// attachment to dodge collisions; derivation alone scopes every block.
const EXPLICIT_TRIGGERS: Partial<Record<keyof typeof PRIMITIVE_SHEET_CSS, readonly string[]>> = {};

export const PRIMITIVE_SHEETS: Readonly<Record<string, PrimitiveStyleSource>> = Object.fromEntries(
  (Object.keys(PRIMITIVE_SHEET_CSS) as Array<keyof typeof PRIMITIVE_SHEET_CSS>).map((root) => [
    root,
    {
      root,
      css: PRIMITIVE_SHEET_CSS[root],
      ...(CONSUMER_VARS[root] !== undefined ? { consumerVars: CONSUMER_VARS[root] } : {}),
      ...(EXPLICIT_TRIGGERS[root] !== undefined ? { triggers: EXPLICIT_TRIGGERS[root] } : {}),
    },
  ]),
);

export {
  validatePrimitiveOwnership,
  validateThemedCss,
  type PrimitiveOwnershipIssue,
} from "./validate-sheet.ts";
export type { ThemedCssDiagnostic } from "./parse-sheet.ts";
export { parsePrimitiveSheet } from "./parse-sheet.ts";
export {
  checkSheetCollisions,
  extractRootClaims,
  transformSheetToClassMode,
} from "./scope-check.ts";
export type {
  ComponentToken,
  PrimitiveComponent,
  PrimitiveContract,
} from "./manifest.ts";
export {
  claimedElements,
  paintedElements,
  primitiveCategories,
  primitiveCustomTags,
  primitiveComponents,
  primitiveContracts,
  primitiveReadsByGroup,
  primitiveVariants,
  primitiveElements,
} from "./manifest.ts";
export type { PrimitiveCategory, PrimitiveElement } from "./categories.ts";
export { type PaintKey, paintKeyOf } from "./scope.ts";
