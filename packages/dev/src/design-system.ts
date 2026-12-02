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

const spin = createDesignSystem({
  root: "",
  brands: designLanguages,
  palettes: demoPalettes,
  spacings: demoSpacings,
});

export default spin;
