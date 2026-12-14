/** Border editor: width/style/colour fields plus a specimen box wearing the edge. */
import { STROKE_STYLES } from "../../lib/tokens.ts";
import type { Composite, CompositeLadders } from "../../lib/tokens.ts";
import { ChoiceField, ColourField, StepField } from "./CompositeEditor.tsx";

import { ui, v } from "@spinjs/spinnaret/runtime";
import { tokens } from "studio-ui/tokens";
type Border = Extract<Composite, { type: "border" }>;

const STYLES = STROKE_STYLES;
const ROW = ui({ display: "flex", alignItems: "end", gap: tokens.spacing[3], flexWrap: "wrap" });

export default function BorderEditor(props: {
  composite: Border;
  ladders: CompositeLadders;
  /** Called with the composite as the parts now stand. */
  onCommit: (composite: Border) => boolean;
}) {
  const change = (part: Partial<Border>): boolean =>
    props.onCommit({ ...props.composite, ...part });

  // Specimen edge reaches the box only as custom properties; an empty part
  // falls back to the CSS initial so absence paints no edge.
  const specimen = (): Record<string, string> => ({
    "--border-specimen-width":
      props.composite.width === "" ? "medium" : props.composite.width,
    "--border-specimen-style":
      props.composite.style === "" ? "none" : props.composite.style,
    "--border-specimen-color":
      props.composite.color === "" ? "currentcolor" : props.composite.color,
  });

  return (
    <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2] })}>
      <div class={ROW}>
        <StepField
          label="Width"
          value={props.composite.width}
          steps={props.ladders.widths}
          onPick={(value) => change({ width: value })}
        />
        <ChoiceField
          label="Style"
          value={props.composite.style}
          choices={STYLES}
          onPick={(value) => change({ style: value })}
        />
        <ColourField
          label="Colour"
          value={props.composite.color}
          steps={props.ladders.colors}
          onPick={(value) => change({ color: value })}
        />
      </div>
      <div
        class={ui({
          height: tokens.spacing[10],
          width: tokens.spacing[24],
          borderRadius: tokens.radius.md,
          backgroundColor: tokens.color.surface_raised,
          borderWidth: v("--border-specimen-width", tokens.border.width),
          borderStyle: v("--border-specimen-style", tokens.border.style.none.style),
          borderColor: v("--border-specimen-color", "transparent"),
        })}
        style={specimen()}
        aria-hidden="true"
      />
    </div>
  );
}
