import { tokens } from "@spinjs/theme/tokens";
import { animate, blur, definePrimitive, mix, translate } from "@spinjs/spinnaret/runtime";

export const button = definePrimitive("button", {
  base: {
    display: "inline-flex",
    width: "fit",
    maxWidth: "full",
    alignItems: "center",
    justifyContent: "center",
    gap: tokens.spacing[2],
    minHeight: tokens.height.control,
    paddingInline: tokens.spacing[4],
    paddingBlock: tokens.spacing[2],
    textStyle: "label",
    backgroundColor: tokens.color.surface_raised,
    borderRadius: tokens.radius.control,
    boxShadow: tokens.shadow.control,
    borderWidth: tokens.border.width,
    borderStyle: "solid",
    borderColor: tokens.color.border_control,
    color: tokens.color.text,
    boxSizing: "border-box",
    transitionProperty: "default",
    transitionDuration: tokens.motion.duration.fast,
    transitionTimingFunction: tokens.motion.easing.standard,
    cursor: "pointer",
    userSelect: "none",
    textAlign: "center",
    textDecoration: "none",
    whiteSpace: "normal",
    overflowWrap: "break-word",
    verticalAlign: "middle",
    backdropFilter: blur(tokens.surface.blur),
    WebkitBackdropFilter: blur(tokens.surface.blur),
    WebkitTapHighlightColor: "transparent",
    touchAction: "manipulation",
    nest: {
      "& svg": { width: tokens.icon.md, height: tokens.icon.md, flexShrink: 0 },
      "& [data-icon]": { width: tokens.icon.md, height: tokens.icon.md, flexShrink: 0 },
    },
  },
  variants: {
    tone: {
      primary: {
        backgroundColor: tokens.color.primary,
        color: tokens.color.on_primary,
        borderColor: tokens.color.primary,
      },
      secondary: {
        backgroundColor: tokens.color.secondary,
        color: tokens.color.on_secondary,
        borderColor: tokens.color.border_control,
      },
      outline: {
        borderColor: tokens.color.accent,
        boxShadow: "none",
        backgroundColor: "transparent",
        color: tokens.color.text,
      },
      ghost: {
        borderColor: "transparent",
        boxShadow: "none",
        backgroundColor: "transparent",
        backdropFilter: "none",
        WebkitBackdropFilter: "none",
        color: tokens.color.text,
      },
      subtle: {
        backgroundColor: tokens.color.surface_raised,
        borderColor: tokens.color.border_control,
        boxShadow: "none",
        color: tokens.color.text,
      },
      danger: {
        backgroundColor: tokens.color.semantic.error,
        color: tokens.color.on_semantic_error,
        borderColor: tokens.color.semantic.error,
      },
      "danger-outline": {
        borderColor: tokens.color.semantic.error,
        boxShadow: "none",
        backgroundColor: "transparent",
        color: mix(tokens.color.text, tokens.color.semantic.error, 38),
      },
      "danger-subtle": {
        backgroundColor: mix(tokens.color.semantic.error, tokens.color.surface_raised, 12),
        borderColor: "transparent",
        boxShadow: "none",
        color: mix(tokens.color.text, tokens.color.semantic.error, 38),
      },
      contrast: {
        backgroundColor: tokens.color.text,
        color: tokens.color.surface,
        borderColor: tokens.color.text,
      },
      bare: {
        width: "auto",
        minHeight: 0,
        backgroundColor: "transparent",
        borderColor: "transparent",
        borderRadius: tokens.radius.none,
        boxShadow: "none",
        backdropFilter: "none",
        WebkitBackdropFilter: "none",
        paddingInline: tokens.spacing[0],
        paddingBlock: tokens.spacing[0],
        borderWidth: 0,
        color: "inherit",
        fontWeight: "normal",
        letterSpacing: "normal",
        textTransform: "none",
      },
    },
    size: {
      xs: {
        textStyle: "label",
        paddingInline: tokens.spacing[2],
        paddingBlock: tokens.spacing[1],
        minHeight: tokens.height.control_xs,
      },
      sm: {
        textStyle: "label",
        paddingInline: tokens.spacing[2],
        paddingBlock: tokens.spacing[1],
        minHeight: tokens.height.control_sm,
      },
      md: {
        textStyle: "label",
        paddingInline: tokens.spacing[4],
        paddingBlock: tokens.spacing[2],
        minHeight: tokens.height.control,
      },
      lg: {
        textStyle: "subtitle",
        paddingInline: tokens.spacing[8],
        paddingBlock: tokens.spacing[4],
        minHeight: tokens.height.control_lg,
      },
      icon: {
        width: tokens.height.control,
        height: tokens.height.control,
        minWidth: tokens.height.control,
        padding: tokens.spacing[0],
      },
    },
    width: {
      full: { width: "full" },
    },
    shape: {
      pill: { borderRadius: tokens.radius.full },
      square: { borderRadius: tokens.radius.none },
    },
  },
  states: {
    hover: {
      nest: {
        "&:where(:not(:disabled,[aria-disabled='true'],[aria-busy='true']))": {
          backgroundColor: mix(tokens.color.text, tokens.color.surface_raised, 12),
          boxShadow: tokens.shadow.control_hover,
          transform: translate(tokens.button.hover_lift_x, tokens.button.hover_lift_y),
        },
      },
    },
    active: {
      nest: {
        "&:where(:not(:disabled,[aria-disabled='true'],[aria-busy='true']))": {
          backgroundColor: mix(tokens.color.text, tokens.color.surface_raised, 22),
          boxShadow: tokens.shadow.control_active,
          transform: translate(tokens.button.active_x, tokens.button.active_y),
        },
      },
    },
    focusVisible: {
      outlineWidth: tokens.focus.width,
      outlineStyle: "solid",
      outlineColor: tokens.color.focus_ring,
      outlineOffset: tokens.focus.offset,
    },
    disabled: {
      backgroundColor: tokens.color.disabled,
      color: tokens.color.on_disabled,
      borderColor: tokens.color.on_disabled,
      transform: "none",
      cursor: "not-allowed",
    },
    busy: {
      cursor: "wait",
      nest: {
        "& [data-spinner]": {
          animation: animate("spin", tokens.motion.duration.loop, tokens.motion.easing.linear),
        },
      },
    },
  },
  compoundVariants: [
    {
      when: { tone: "primary" },
      state: "hover",
      apply: {
        nest: {
          "&:where(:not(:disabled,[aria-disabled='true'],[aria-busy='true']))": {
            backgroundColor: mix(tokens.color.text, tokens.color.primary, 10),
            transform: translate(tokens.button.hover_lift_x, tokens.button.hover_lift_y),
          },
        },
      },
    },
    {
      when: { tone: "primary" },
      state: "active",
      apply: {
        nest: {
          "&:where(:not(:disabled,[aria-disabled='true'],[aria-busy='true']))": {
            backgroundColor: mix(tokens.color.text, tokens.color.primary, 20),
            transform: translate(tokens.button.active_x, tokens.button.active_y),
          },
        },
      },
    },
    {
      when: { tone: "secondary" },
      state: "hover",
      apply: {
        nest: {
          "&:where(:not(:disabled,[aria-disabled='true'],[aria-busy='true']))": {
            backgroundColor: mix(tokens.color.on_secondary, tokens.color.secondary, 12),
          },
        },
      },
    },
    {
      when: { tone: "secondary" },
      state: "active",
      apply: {
        nest: {
          "&:where(:not(:disabled,[aria-disabled='true'],[aria-busy='true']))": {
            backgroundColor: mix(tokens.color.on_secondary, tokens.color.secondary, 22),
          },
        },
      },
    },
    {
      when: { tone: "danger" },
      state: "hover",
      apply: {
        nest: {
          "&:where(:not(:disabled,[aria-disabled='true'],[aria-busy='true']))": {
            backgroundColor: mix(tokens.color.text, tokens.color.semantic.error, 10),
          },
        },
      },
    },
    {
      when: { tone: "danger" },
      state: "active",
      apply: {
        nest: {
          "&:where(:not(:disabled,[aria-disabled='true'],[aria-busy='true']))": {
            backgroundColor: mix(tokens.color.text, tokens.color.semantic.error, 20),
          },
        },
      },
    },
    {
      when: { tone: "contrast" },
      state: "hover",
      apply: {
        nest: {
          "&:where(:not(:disabled,[aria-disabled='true'],[aria-busy='true']))": {
            backgroundColor: mix(tokens.color.surface, tokens.color.text, 12),
          },
        },
      },
    },
    {
      when: { tone: "contrast" },
      state: "active",
      apply: {
        nest: {
          "&:where(:not(:disabled,[aria-disabled='true'],[aria-busy='true']))": {
            backgroundColor: mix(tokens.color.surface, tokens.color.text, 22),
          },
        },
      },
    },
    {
      when: { tone: "outline" },
      state: "hover",
      apply: {
        nest: {
          "&:where(:not(:disabled,[aria-disabled='true'],[aria-busy='true']))": {
            backgroundColor: mix(tokens.color.text, tokens.color.surface_raised, 12),
            boxShadow: "none",
          },
        },
      },
    },
    {
      when: { tone: "outline" },
      state: "active",
      apply: {
        nest: {
          "&:where(:not(:disabled,[aria-disabled='true'],[aria-busy='true']))": {
            backgroundColor: mix(tokens.color.text, tokens.color.surface_raised, 22),
            boxShadow: "none",
          },
        },
      },
    },
    {
      when: { tone: "ghost" },
      state: "hover",
      apply: {
        nest: {
          "&:where(:not(:disabled,[aria-disabled='true'],[aria-busy='true']))": {
            boxShadow: "none",
            transform: "none",
          },
        },
      },
    },
    {
      when: { tone: "ghost" },
      state: "active",
      apply: {
        nest: {
          "&:where(:not(:disabled,[aria-disabled='true'],[aria-busy='true']))": { boxShadow: "none", transform: "none" },
        },
      },
    },
    {
      when: { tone: "subtle" },
      state: "hover",
      apply: {
        nest: {
          "&:where(:not(:disabled,[aria-disabled='true'],[aria-busy='true']))": {
            boxShadow: "none",
            transform: "none",
          },
        },
      },
    },
    {
      when: { tone: "subtle" },
      state: "active",
      apply: {
        nest: {
          "&:where(:not(:disabled,[aria-disabled='true'],[aria-busy='true']))": { boxShadow: "none", transform: "none" },
        },
      },
    },
    {
      when: { tone: "bare" },
      state: "hover",
      apply: {
        nest: {
          "&:where(:not(:disabled,[aria-disabled='true'],[aria-busy='true']))": {
            backgroundColor: "transparent",
            boxShadow: "none",
            transform: "none",
          },
        },
      },
    },
    {
      when: { tone: "bare" },
      state: "active",
      apply: {
        nest: {
          "&:where(:not(:disabled,[aria-disabled='true'],[aria-busy='true']))": {
            backgroundColor: "transparent",
            boxShadow: "none",
            transform: "none",
          },
        },
      },
    },
    {
      when: { tone: "bare" },
      state: "disabled",
      apply: {
        backgroundColor: "transparent",
        color: tokens.color.text_muted,
        borderColor: "transparent",
        boxShadow: "none",
      },
    },
    {
      when: { tone: "danger-outline" },
      state: "hover",
      apply: {
        nest: {
          "&:where(:not(:disabled,[aria-disabled='true'],[aria-busy='true']))": {
            backgroundColor: mix(tokens.color.semantic.error, tokens.color.surface_raised, 12),
            boxShadow: "none",
          },
        },
      },
    },
    {
      when: { tone: "danger-outline" },
      state: "active",
      apply: {
        nest: {
          "&:where(:not(:disabled,[aria-disabled='true'],[aria-busy='true']))": {
            backgroundColor: mix(tokens.color.semantic.error, tokens.color.surface_raised, 22),
            boxShadow: "none",
          },
        },
      },
    },
    {
      when: { tone: "danger-subtle" },
      state: "hover",
      apply: {
        nest: {
          "&:where(:not(:disabled,[aria-disabled='true'],[aria-busy='true']))": {
            backgroundColor: mix(tokens.color.semantic.error, tokens.color.surface_raised, 20),
            boxShadow: "none",
          },
        },
      },
    },
    {
      when: { tone: "danger-subtle" },
      state: "active",
      apply: {
        nest: {
          "&:where(:not(:disabled,[aria-disabled='true'],[aria-busy='true']))": {
            backgroundColor: mix(tokens.color.semantic.error, tokens.color.surface_raised, 28),
            boxShadow: "none",
          },
        },
      },
    },
  ],
});
