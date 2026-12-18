import { type JSX, Show } from "solid-js";
import { WebGlyph } from "@spinjs/kit/web";
import { em, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "studio-ui/tokens";

const GLYPH = ui({
  display: "inline-block",
  verticalAlign: em(-0.125),
  width: tokens.icon.sm,
  height: tokens.icon.sm,
  marginInlineEnd: tokens.spacing[1],
});

export function SpinFile(props: { readonly path: string }): JSX.Element {
  return (
    <span>
      <Show when={props.path.endsWith(".spin")}>
        <WebGlyph class={GLYPH} />
      </Show>
      {props.path}
    </span>
  );
}
