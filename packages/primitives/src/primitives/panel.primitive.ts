import { tokens } from "@spinjs/theme/tokens";
import { blur, defineSlotPrimitive } from "@spinjs/spinnaret/runtime";

// Migrated from the panel sheet: the popover surface plus list part.
// Highlighted, disabled, and divider rows nest under the root.
export const panel = defineSlotPrimitive("panel", {
  slots: {
    root: {
      base: {
        display: "block",
        width: "full",
        minWidth: 0,
        backgroundColor: tokens.color.surface_raised,
        borderWidth: tokens.border.width,
        borderStyle: "solid",
        borderColor: tokens.color.border,
        borderRadius: tokens.radius.surface,
        boxShadow: tokens.shadow.lg,
        padding: tokens.spacing[2],
        backdropFilter: blur(tokens.surface.blur),
        WebkitBackdropFilter: blur(tokens.surface.blur),
        nest: {
          "&[popover]:not(:popover-open)": { display: "none" },
          '[data-highlighted]:not([data-disabled]), [data-selected]:not([data-disabled]):not([aria-selected="true"])':
            {
              backgroundColor: tokens.color.surface,
            },
          hr: { marginBlock: tokens.spacing[1] },
          "[data-disabled]": { color: tokens.color.text_muted, cursor: "not-allowed" },
            minWidth: 0,
            overflowWrap: "anywhere",
        },
      },
    },
    list: {
      base: {
        display: "flex",
        flexDirection: "column",
        gap: tokens.spacing[1],
        minWidth: 0,
      },
    },
  },
});
