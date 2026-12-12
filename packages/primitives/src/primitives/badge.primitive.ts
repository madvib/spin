import { tokens } from "@spinjs/theme/tokens";
import { definePrimitive, div, mix, text } from "@spinjs/spinnaret/runtime";

// Tones cross styles via compounds; muted fills mix surface under the tone.
// The base border spends badge.edge (glass: 0px); neutral re-asserts
// border.width, over the base.
export const badge = definePrimitive("badge", {
  base: {
    display: "inline-flex",
    alignItems: "center",
    gap: tokens.spacing[1],
    width: "fit",
    borderRadius: tokens.radius.badge,
    textStyle: "caption-emphasized",
    paddingInline: tokens.spacing[2],
    paddingBlock: tokens.spacing[1],
    lineHeight: 1,
    color: tokens.color.text,
    borderWidth: tokens.badge.edge,
    borderStyle: "solid",
    borderColor: tokens.color.border,
  },
  variants: {
    tone: {
      primary: { backgroundColor: tokens.color.primary, color: tokens.color.on_primary },
      secondary: { backgroundColor: tokens.color.secondary, color: tokens.color.on_secondary },
      neutral: {
        backgroundColor: tokens.color.surface_raised,
        borderWidth: tokens.border.width,
      },
      accent: { backgroundColor: tokens.color.accent, color: tokens.color.on_accent },
      success: {
        backgroundColor: tokens.color.semantic.success,
        color: tokens.color.on_semantic_success,
      },
      warning: {
        backgroundColor: tokens.color.semantic.warning,
        color: tokens.color.on_semantic_warning,
      },
      danger: {
        backgroundColor: tokens.color.semantic.error,
        color: tokens.color.on_semantic_error,
      },
      info: {
        backgroundColor: tokens.color.semantic.info,
        color: tokens.color.on_semantic_info,
      },
    },
    style: {
      solid: {},
      muted: {},
    },
    size: {
      sm: {
        textStyle: "caption",
        paddingInline: tokens.spacing[1],
        paddingBlock: div(tokens.spacing[1], 2),
        lineHeight: 1,
      },
      lg: {
        textStyle: "label",
        paddingInline: tokens.spacing[4],
        paddingBlock: tokens.spacing[1],
        lineHeight: 1,
      },
    },
    dot: {
      true: {
        nest: {
          "&::before": {
            content: text(""),
            flexShrink: 0,
            width: div(tokens.spacing[3], 2),
            height: div(tokens.spacing[3], 2),
            borderRadius: tokens.radius.full,
            backgroundColor: "currentColor",
          },
        },
      },
    },
    pill: {
      true: { borderRadius: tokens.radius.full },
    },
  },
  defaultVariants: { tone: "neutral", style: "solid" },
  compoundVariants: [
    {
      when: { tone: "primary", style: "muted" },
      apply: {
        color: tokens.color.text,
        borderColor: tokens.color.primary,
        backgroundColor: mix(tokens.color.surface_raised, tokens.color.primary, 92),
      },
    },
    {
      when: { tone: "secondary", style: "muted" },
      apply: {
        color: tokens.color.text,
        borderColor: tokens.color.secondary,
        backgroundColor: mix(tokens.color.surface_raised, tokens.color.secondary, 92),
      },
    },
    {
      when: { tone: "neutral", style: "muted" },
      apply: {
        borderWidth: tokens.border.width,
        color: tokens.color.text,
        borderColor: tokens.color.border,
        backgroundColor: mix(tokens.color.surface_raised, tokens.color.border, 92),
      },
    },
    {
      when: { tone: "accent", style: "muted" },
      apply: {
        color: tokens.color.text,
        borderColor: tokens.color.accent,
        backgroundColor: mix(tokens.color.surface_raised, tokens.color.accent, 92),
      },
    },
    {
      when: { tone: "success", style: "muted" },
      apply: {
        color: tokens.color.text,
        borderColor: tokens.color.semantic.success,
        backgroundColor: mix(tokens.color.surface_raised, tokens.color.semantic.success, 92),
      },
    },
    {
      when: { tone: "warning", style: "muted" },
      apply: {
        color: tokens.color.text,
        borderColor: tokens.color.semantic.warning,
        backgroundColor: mix(tokens.color.surface_raised, tokens.color.semantic.warning, 92),
      },
    },
    {
      when: { tone: "danger", style: "muted" },
      apply: {
        color: tokens.color.text,
        borderColor: tokens.color.semantic.error,
        backgroundColor: mix(tokens.color.surface_raised, tokens.color.semantic.error, 92),
      },
    },
    {
      when: { tone: "info", style: "muted" },
      apply: {
        color: tokens.color.text,
        borderColor: tokens.color.semantic.info,
        backgroundColor: mix(tokens.color.surface_raised, tokens.color.semantic.info, 92),
      },
    },
  ],
});
