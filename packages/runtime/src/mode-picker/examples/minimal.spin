<script lang="ts">
import { icon } from "@spinjs/spinnaret/runtime";
import { button, hide } from "@spinjs/spin/primitives";
import { ui } from "@spinjs/spin";
import { tokens } from "@spinjs/theme/tokens";
import { modePicker } from "@spinjs/spin/machines";

const mode = modePicker({ hideWhenSingle: true, defaultValue: "system" });
</script>

<button
  {...mode.Trigger({
    base: `${button({ tone: "bare" })} ${ui({ display: "inline-flex", height: tokens.spacing[8], width: tokens.spacing[8], alignItems: "center", justifyContent: "center", borderRadius: tokens.radius.md, color: tokens.color.text, transitionProperty: "colors", states: { hover: { backgroundColor: tokens.color.surface } } })}`,
    disabled: ui({ opacity: 0.5, cursor: "not-allowed" }),
  })}
>
  <span {...mode.Icon({ base: ui({ display: "inline-flex", height: tokens.spacing[5], width: tokens.spacing[5], alignItems: "center", justifyContent: "center" }) })}>
    <span class={`${icon("sun", { size: "md" })} ${ui({ display: "inline-block", height: tokens.spacing[5], width: tokens.spacing[5] })}`} show={mode.singleMode ? mode.resolvedMode === "light" : mode.next === "light"}></span>
    <span class={`${icon("moon", { size: "md" })} ${ui({ display: "inline-block", height: tokens.spacing[5], width: tokens.spacing[5] })}`} show={mode.singleMode ? mode.resolvedMode === "dark" : mode.next === "dark"}></span>
    <span class={`${icon("monitor", { size: "md" })} ${ui({ display: "inline-block", height: tokens.spacing[5], width: tokens.spacing[5] })}`} show={!mode.singleMode && mode.next === "system"}></span>
  </span>
  <span class={hide()}>{mode.label}</span>
</button>
