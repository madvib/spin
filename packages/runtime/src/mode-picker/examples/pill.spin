<script lang="ts">
import { icon } from "@spinjs/spinnaret/runtime";
import { button, label } from "@spinjs/spin/primitives";
import { ui } from "@spinjs/spin";
import { tokens } from "@spinjs/theme/tokens";
import { modePicker } from "@spinjs/spin/machines";

const mode = modePicker({ defaultValue: "system" });
</script>

<button
  {...mode.Trigger({
    base: `${button({ tone: "bare" })} ${ui({ display: "inline-flex", alignItems: "center", gap: tokens.spacing[2], borderRadius: tokens.radius.full, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface, paddingInline: tokens.spacing[3], paddingBlock: tokens.spacing[1], transitionProperty: "colors", states: { hover: { backgroundColor: tokens.color.surface_raised } } })}`,
    disabled: ui({ opacity: 0.5, cursor: "not-allowed" }),
  })}
>
  <span {...mode.Icon({ base: ui({ display: "inline-flex", height: tokens.spacing[5], width: tokens.spacing[5], alignItems: "center", justifyContent: "center" }) })}>
    <span class={`${icon("sun", { size: "md" })} ${ui({ display: "inline-block", height: tokens.spacing[5], width: tokens.spacing[5] })}`} show={mode.singleMode ? mode.resolvedMode === "light" : mode.value === "light"}></span>
    <span class={`${icon("moon", { size: "md" })} ${ui({ display: "inline-block", height: tokens.spacing[5], width: tokens.spacing[5] })}`} show={mode.singleMode ? mode.resolvedMode === "dark" : mode.value === "dark"}></span>
    <span class={`${icon("monitor", { size: "md" })} ${ui({ display: "inline-block", height: tokens.spacing[5], width: tokens.spacing[5] })}`} show={!mode.singleMode && mode.value === "system"}></span>
  </span>
  <span {...mode.Label({ base: `${label()} ${ui({ display: "block" })}` })}>{mode.singleMode ? mode.resolvedMode : mode.value}</span>
</button>
