import { cx, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "studio-ui/tokens";
import { button, panel } from "studio-ui/primitives";

export const row = ui({
  display: "flex",
  alignItems: "center",
  gap: tokens.spacing[2],
  minWidth: 0,
});
export const quiet = cx(
  button({ tone: "bare", size: "sm" }),
  ui({
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    minHeight: tokens.spacing[8],
    minWidth: tokens.spacing[8],
    gap: tokens.spacing[2],
    color: tokens.color.neutral[700],
    borderRadius: tokens.radius.md,
    paddingInline: tokens.spacing[2],
    transitionProperty: "colors",
    transitionDuration: tokens.motion.duration.fast,
    states: { hover: { backgroundColor: tokens.color.neutral[200], color: tokens.color.text } },
  }),
);
export const surface = cx(
  panel({}).root,
  ui({
    display: "flex",
    flexDirection: "column",
    gap: tokens.spacing[3],
    padding: tokens.spacing[4],
    backgroundColor: tokens.color.neutral[100],
    borderColor: tokens.color.neutral[300],
    borderWidth: tokens.border.width,
    borderStyle: "solid",
    borderRadius: tokens.radius.lg,
    boxShadow: tokens.shadow.lg,
    pointerEvents: "auto",
    minWidth: 0,
  }),
);
export const mono = ui({
  textStyle: "code",
  fontSize: tokens.font.size.xs,
  color: tokens.color.neutral[700],
  overflowWrap: "anywhere",
});
export const spread = cx(row, ui({ justifyContent: "between" }));
export const caption = ui({ textStyle: "caption", color: tokens.color.neutral[700] });
export const words = (value: string) =>
  value.replace(/[-_.]/g, " ").replace(/^./, (c) => c.toUpperCase());
export const stack = ui({
  display: "flex",
  flexDirection: "column",
  gap: tokens.spacing[2],
  minWidth: 0,
});
export const smallPanel = ui({
  backgroundColor: tokens.color.neutral[50],
  borderRadius: tokens.radius.md,
  padding: tokens.spacing[3],
});
