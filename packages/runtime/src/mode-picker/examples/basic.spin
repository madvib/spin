<script lang="ts">
import { icon } from "@spinjs/spinnaret/runtime";
import { button, hide } from "@spinjs/spin/primitives";
import { ui } from "@spinjs/spin";
import { tokens } from "@spinjs/theme/tokens";
import { modePicker } from "@spinjs/spin/machines";

const mode = modePicker({ defaultValue: "system" });
</script>

<button
  {...mode.Trigger({
    base: `${button({ tone: "subtle", size: "sm" })} ${ui({ height: tokens.height.control_sm, width: tokens.height.control_sm, padding: 0 })}`,
    disabled: ui({ opacity: 0.5, cursor: "not-allowed" }),
  })}
>
  <span {...mode.Icon({ base: ui({ display: "inline-flex", height: tokens.spacing[5], width: tokens.spacing[5], alignItems: "center", justifyContent: "center" }) })}>
    <span class={`${icon("sun", { size: "md" })} ${ui({ display: "inline-block" })}`} show={mode.singleMode ? mode.resolvedMode === "light" : mode.next === "light"}></span>
    <span class={`${icon("moon", { size: "md" })} ${ui({ display: "inline-block" })}`} show={mode.singleMode ? mode.resolvedMode === "dark" : mode.next === "dark"}></span>
    <span class={`${icon("monitor", { size: "md" })} ${ui({ display: "inline-block" })}`} show={!mode.singleMode && mode.next === "system"}></span>
  </span>
  <span class={hide()}>{mode.label}</span>
</button>
