import { tokens } from "@spinjs/theme/tokens";
import { definePrimitive, rem, side } from "@spinjs/spinnaret/runtime";

// Migrated from the tooltip sheet (`tooltip { @apply invisible absolute
// z-dropdown type-caption bg-surface-raised border rounded-sm py-1 px-2
// overflow-hidden; color: var(--color-text); width: max-content;
// max-width: var(--tooltip-max-width) }`, `--tooltip-max-width` = rem(16),
// plus the `tooltip:popover-open` reveal): a hidden absolute chip at rest.
// Selections match by class; tags appear only in nested refinements, so a
// bare <tooltip> needs `tooltip()` on it like every other element primitive.
// Group reveal rides nested ancestor selectors: primitive `states` take
// suffix pseudos only, group states are utilities-only.
export const tooltip = definePrimitive("tooltip", {
  base: {
      visibility: "hidden",
      position: "absolute",
      zIndex: tokens.z_index.dropdown,
      textStyle: "caption",
      backgroundColor: tokens.color.surface_raised,
      border: side(tokens.border.width, "solid", tokens.color.border),
      borderRadius: tokens.radius.sm,
      paddingBlock: tokens.spacing[1],
      paddingInline: tokens.spacing[2],
      overflow: "hidden",
      color: tokens.color.text,
      width: "max-content",
      maxWidth: rem(16),
      insetInlineStart: 0,
      top: "full",
      nest: {
      ".group:hover &": { visibility: "visible" },
      ".group:focus-visible &": { visibility: "visible" },
      "&:popover-open": { visibility: "visible" }
    }
    },
});
