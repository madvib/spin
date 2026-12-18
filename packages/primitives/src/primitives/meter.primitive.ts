import { tokens } from "@spinjs/theme/tokens";
import { definePrimitive } from "@spinjs/spinnaret/runtime";
import type { StyleDecls } from "@spinjs/spinnaret/runtime";

const webkitValue: StyleDecls = { WebkitAppearance: "none" };
const mozBar: StyleDecls = {
  borderRadius: tokens.radius.full,
  MozAppearance: "none",
};

export const meter = definePrimitive("meter", {
  base: {
    display: "block",
    width: "full",
    height: tokens.spacing[2],
    textStyle: "label",
    backgroundColor: tokens.color.field,
    borderWidth: tokens.border.width,
    borderStyle: "solid",
    borderColor: tokens.color.border,
    borderRadius: tokens.radius.full,
    overflow: "hidden",
    WebkitAppearance: "none",
    MozAppearance: "none",
    appearance: "none",
    backgroundImage: "none",
    nest: {
      "&::-webkit-meter-bar": {
        backgroundColor: "transparent",
        borderWidth: 0,
        borderRadius: tokens.radius.none,
        height: "full",
      },
      "&::-webkit-meter-optimum-value": {
        backgroundColor: tokens.color.semantic.success,
        ...webkitValue,
      },
      "&::-webkit-meter-suboptimum-value": {
        backgroundColor: tokens.color.semantic.warning,
        ...webkitValue,
      },
      "&::-webkit-meter-even-less-good-value": {
        backgroundColor: tokens.color.semantic.error,
        ...webkitValue,
      },
      "&::-moz-meter-bar": {
        backgroundColor: tokens.color.semantic.success,
        ...mozBar,
      },
      "&:-moz-meter-sub-optimum::-moz-meter-bar": {
        backgroundColor: tokens.color.semantic.warning,
        ...mozBar,
      },
      "&:-moz-meter-sub-sub-optimum::-moz-meter-bar": {
        backgroundColor: tokens.color.semantic.error,
        ...mozBar,
      },
    },
  },
  variants: {
    size: {
      sm: { height: tokens.spacing[1] },
      md: { height: tokens.spacing[2] },
      lg: { height: tokens.spacing[3] },
    },
  },
});
