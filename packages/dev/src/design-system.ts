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

// The built-in design system: Spin's design languages double as its
// starter brand documents — the token sets a new project selects from
// before authoring its own brand. A language is a taxonomy with reference
// values, not a brand; users replace these with their own brand documents.
const spin = createDesignSystem({
  root: "",
  brands: designLanguages,
  palettes: demoPalettes,
  spacings: demoSpacings,
});

export default spin;
