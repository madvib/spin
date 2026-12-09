import { tokens } from "@spinjs/theme/tokens";
import { definePrimitive, mix, mul } from "@spinjs/spinnaret/runtime";

// Migrated from the alert sheet. Tones tint the inline-start border;
// muted fills mix surface under the tone (the sheet's color-mix,
// made explicit). Role shaping lives in alertElements below (attribute-driven).
// `flexWrap` is inert on the block base but live when a consumer
// overrides `display: "flex"` (the horizontal layout), matching the sheet.
// Dead on arrival: the unset --alert-padding knobs.
export const alert = definePrimitive("alert", {
  base: {
    display: "block",
    flexWrap: "wrap",
    borderRadius: tokens.radius.surface,
    backgroundColor: tokens.color.surface_raised,
    textStyle: "label",
    paddingBlock: tokens.spacing[2],
    paddingInline: tokens.spacing[4],
    color: tokens.color.text,
    borderWidth: tokens.border.width,
    borderStyle: "solid",
    borderColor: tokens.color.border,
    nest: {
      '&:is([role="status"], [role="alert"])': {
        borderStartStartRadius: 0,
        borderEndStartRadius: 0,
      },
      '&[role="status"]': { borderInlineStartWidth: mul(tokens.border.width, 3) },
      '&[role="alert"]': {
        borderInlineStartWidth: mul(tokens.border.width, 5),
        fontWeight: tokens.font.style.body_emphasized.weight,
      },
    },
  },
  variants: {
    tone: {
      accent: { borderInlineStartColor: tokens.color.accent },
      success: { borderInlineStartColor: tokens.color.semantic.success },
      warning: { borderInlineStartColor: tokens.color.semantic.warning },
      danger: { borderInlineStartColor: tokens.color.semantic.error },
      primary: { borderInlineStartColor: tokens.color.primary },
      secondary: { borderInlineStartColor: tokens.color.secondary },
      neutral: { borderInlineStartColor: tokens.color.border },
    },
    style: {
      solid: {},
      muted: {},
    },
  },
  defaultVariants: { tone: "neutral", style: "solid" },
  compoundVariants: [
    {
      when: { tone: "accent", style: "muted" },
      apply: { backgroundColor: mix(tokens.color.surface_raised, tokens.color.accent, 92) },
    },
    {
      when: { tone: "success", style: "muted" },
      apply: {
        backgroundColor: mix(tokens.color.surface_raised, tokens.color.semantic.success, 92),
      },
    },
    {
      when: { tone: "warning", style: "muted" },
      apply: {
        backgroundColor: mix(tokens.color.surface_raised, tokens.color.semantic.warning, 92),
      },
    },
    {
      when: { tone: "danger", style: "muted" },
      apply: {
        backgroundColor: mix(tokens.color.surface_raised, tokens.color.semantic.error, 92),
      },
    },
    {
      when: { tone: "primary", style: "muted" },
      apply: { backgroundColor: mix(tokens.color.surface_raised, tokens.color.primary, 92) },
    },
    {
      when: { tone: "secondary", style: "muted" },
      apply: { backgroundColor: mix(tokens.color.surface_raised, tokens.color.secondary, 92) },
    },
    {
      when: { tone: "neutral", style: "muted" },
      apply: { backgroundColor: mix(tokens.color.surface_raised, tokens.color.border, 92) },
    },
  ],
});
