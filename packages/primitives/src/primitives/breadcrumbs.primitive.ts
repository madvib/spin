import { tokens } from "@spinjs/theme/tokens";
import { defineSlotPrimitive, text } from "@spinjs/spinnaret/runtime";

// Migrated from the breadcrumbs sheet. Box is a plain root selection;
// arrow nests its separator-glyph swap under the selection.
export const breadcrumbs = defineSlotPrimitive("breadcrumbs", {
  slots: {
    root: {
      base: {
        textStyle: "label-regular",
        color: tokens.color.text_muted,
        nest: {
          a: { textDecoration: "none", color: tokens.color.text },
          "a:hover": {
            textDecoration: "underline",
            textDecorationColor: tokens.color.text_muted,
          },
          '[aria-current="page"]': { color: tokens.color.text_muted },
          li: {
            display: "inline-flex",
            alignItems: "center",
            margin: tokens.spacing[0],
          },
          "li + li::before": {
            color: tokens.color.text_muted,
            paddingLeft: tokens.spacing[2],
            paddingRight: tokens.spacing[2],
            content: text("/"),
          },
        },
      },
      variants: {
        box: {
          true: {
            display: "inline-flex",
            backgroundColor: tokens.color.surface_raised,
            borderWidth: tokens.border.width,
            borderStyle: "solid",
            borderColor: tokens.color.border,
            borderRadius: tokens.radius.surface,
            padding: tokens.spacing[2],
          },
        },
        arrow: {
          true: {
            nest: {
              "li + li::before": { color: tokens.color.text_muted, content: text("›") },
            },
          },
        },
      },
    },
    list: {
      base: {
        display: "flex",
        textStyle: "body-sm",
        flexWrap: "wrap",
        alignItems: "baseline",
        margin: tokens.spacing[0],
        padding: tokens.spacing[0],
        gap: tokens.spacing[2],
        listStyleType: "none",
      },
    },
  },
});
