import { definePrimitive } from "@spinjs/runtime";
import { tokens } from "playground-ui/tokens";

export const capacity = definePrimitive("capacity", {
  base: {
    display: "inline-flex",
    alignItems: "center",
    gap: tokens.spacing[1],
    borderRadius: tokens.radius.full,
    paddingInline: tokens.spacing[2],
    paddingBlock: tokens.spacing[0],
    textStyle: "caption-emphasized",
  },
  variants: {
    tone: {
      ok: {
        backgroundColor: tokens.color.semantic.success,
        color: tokens.color.on_semantic_success,
      },
      warn: {
        backgroundColor: tokens.color.semantic.warning,
        color: tokens.color.on_semantic_warning,
      },
      bad: {
        backgroundColor: tokens.color.semantic.error,
        color: tokens.color.on_semantic_error,
      },
    },
  },
  defaultVariants: { tone: "ok" },
});
