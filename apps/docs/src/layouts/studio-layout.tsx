import type { JSX } from "solid-js";
import { ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "minimal-ui/tokens";

export function WorkspaceLayout(props: { children: JSX.Element }): JSX.Element {
  return (
    <div
      class={ui({
        display: "flex",
        height: "full",
        minHeight: 0,
        flexDirection: "column",
        overflowY: "auto",
        scrollbarWidth: "none",
        backgroundColor: tokens.color.surface,
      })}
    >
      <div class={ui({ minHeight: 0, flex: 1 })}>{props.children}</div>
    </div>
  );
}
