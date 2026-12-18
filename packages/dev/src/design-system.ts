/** Spin's built-in design system and the design-system API. */

import { demoPalettes, demoSpacings, designLanguages } from "@spinjs/theme";
import { createDesignSystem } from "@spinjs/server/project";

export {
  createDesignSystem,
  generateDesignSystemManifest,
  writeDesignSystemManifest,
} from "@spinjs/server/project";
export type {
  DesignSystem,
  DesignSystemCallOptions,
  DesignSystemManifest,
  DesignSystemOptions,
  DesignSystemStrictness,
} from "@spinjs/server/project";
export type {
  SpinIntegration,
  SpinIntegration as SpinConfig,
} from "@spinjs/server/project";

// Invariant: the built-in design system offers Spin's design languages as
// starter brands; a language is a taxonomy with reference values, not a brand.
const spin = createDesignSystem({
  root: "",
  brands: designLanguages,
  palettes: demoPalettes,
  spacings: demoSpacings,
});

export default spin;
