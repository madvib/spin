import { join } from "node:path";
import { createDesignSystem } from "@spinjs/dev/design-system";
import studioTheme from "./theme.json" with { type: "json" };

const studio = createDesignSystem({
  root: join(import.meta.dirname, "spin"),
  brands: { studio: studioTheme },
});

export default studio({ brand: "studio" });
