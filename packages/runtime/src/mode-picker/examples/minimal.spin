<script lang="ts">
import { icon } from "@spinjs/spinnaret/runtime";
import { button, hide } from "@spinjs/spin/primitives";
import { ui } from "@spinjs/spin";
import { tokens } from "@spinjs/theme/tokens";
import { modePicker } from "@spinjs/spin/machines";

const s = modePicker({ hideWhenSingle: true, defaultValue: "system" });
</script>

<button
  {...s.Trigger({
    base: `${button({ tone: "bare" })} ${ui({ display: "inline-flex", height: tokens.spacing[8], width: tokens.spacing[8], alignItems: "center", justifyContent: "center", borderRadius: tokens.radius.md, color: tokens.color.text, transitionProperty: "colors", states: { hover: { backgroundColor: tokens.color.surface } } })}`,
    disabled: ui({ opacity: 0.5, cursor: "not-allowed" }),
  })}
>
  <span {...s.Icon({ base: ui({ display: "inline-flex", height: tokens.spacing[5], width: tokens.spacing[5], alignItems: "center", justifyContent: "center" }) })}>
    <span class={`${icon("sun", { size: "md" })} ${ui({ display: "inline-block", height: tokens.spacing[5], width: tokens.spacing[5] })}`} show={s.singleMode ? s.resolvedMode === "light" : s.next === "light"}></span>
    <span class={`${icon("moon", { size: "md" })} ${ui({ display: "inline-block", height: tokens.spacing[5], width: tokens.spacing[5] })}`} show={s.singleMode ? s.resolvedMode === "dark" : s.next === "dark"}></span>
    <span class={`${icon("monitor", { size: "md" })} ${ui({ display: "inline-block", height: tokens.spacing[5], width: tokens.spacing[5] })}`} show={!s.singleMode && s.next === "system"}></span>
  </span>
  <span class={hide()}>{s.label}</span>
</button>
