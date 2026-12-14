<script lang="ts">
import { icon } from "@spinjs/spinnaret/runtime";
import { button, label } from "@spinjs/runtime/primitives";
import { ui } from "@spinjs/runtime";
import { tokens } from "@spinjs/theme/tokens";
import { modePicker } from "@spinjs/runtime/mode-picker";

const s = modePicker({ defaultValue: "system" });
</script>

<button
  {...s.Trigger({
    base: `${button({ tone: "bare" })} ${ui({ display: "inline-flex", alignItems: "center", gap: tokens.spacing[2], borderRadius: tokens.radius.full, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface, paddingInline: tokens.spacing[3], paddingBlock: tokens.spacing[1], transitionProperty: "colors", states: { hover: { backgroundColor: tokens.color.surface_raised } } })}`,
    disabled: ui({ opacity: 0.5, cursor: "not-allowed" }),
  })}
>
  <span {...s.Icon({ base: ui({ display: "inline-flex", height: tokens.spacing[4], width: tokens.spacing[4], alignItems: "center", justifyContent: "center" }) })}>
    <span class={`${icon("sun", { size: "sm" })} ${ui({ display: "inline-block", height: tokens.spacing[4], width: tokens.spacing[4] })}`} show={s.singleMode ? s.resolvedMode === "light" : s.value === "light"}></span>
    <span class={`${icon("moon", { size: "sm" })} ${ui({ display: "inline-block", height: tokens.spacing[4], width: tokens.spacing[4] })}`} show={s.singleMode ? s.resolvedMode === "dark" : s.value === "dark"}></span>
    <span class={`${icon("monitor", { size: "sm" })} ${ui({ display: "inline-block", height: tokens.spacing[4], width: tokens.spacing[4] })}`} show={!s.singleMode && s.value === "system"}></span>
  </span>
  <span {...s.Label({ base: `${label()} ${ui({ display: "block" })}` })}>{s.singleMode ? s.resolvedMode : s.value}</span>
</button>
