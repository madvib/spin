import { createDesignSystem } from "@spinjs/dev/design-system";
import { designLanguages } from "@spinjs/dev/theme";

const iris = designLanguages.glassmorphic.color as Record<string, unknown>;

export const kit = createDesignSystem({
  root: "",
  brands: {
    studio: {
      $extends: "minimal",
      color: {
        primary: iris.primary,
        "on-primary": iris["on-primary"],
        "focus-ring": { $value: "{color.primary}" },
      },
      font: {
        style: {
          heading: {
            $type: "typography",
            $value: {
              family: "{font.family.brand}",
              size: "{font.size.xl}",
              weight: "{font.weight.semibold}",
              tracking: "{font.tracking.tight}",
              leading: "{font.leading.tight}",
            },
          },
        },
      },
    },
  },
});
