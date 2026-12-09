<script lang="ts">
import { icon } from "spin/icons";
import { button, hide } from "@spinjs/components/primitives";
import { ui } from "@spinjs/components/styles";
import { tokens } from "spin/tokens";
import { modePicker } from "../mode-picker.presentation.ts";

const s = modePicker({ defaultValue: "system" });
</script>

<button
  {...s.Trigger({
    base: `${button({ tone: "bare" })} ${ui({ display: "inline-flex", height: tokens.height.control_sm, width: tokens.height.control_sm, alignItems: "center", justifyContent: "center", borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface, padding: 0, transitionProperty: "colors", states: { hover: { backgroundColor: tokens.color.surface_raised } } })}`,
    disabled: ui({ opacity: 0.5, cursor: "not-allowed" }),
  })}
>
  <span {...s.Icon({ base: ui({ display: "inline-flex", height: tokens.spacing[4], width: tokens.spacing[4], alignItems: "center", justifyContent: "center" }) })}>
    <span class={`${icon("sun", { size: "sm" })} ${ui({ display: "inline-block" })}`} show={s.singleMode ? s.resolvedMode === "light" : s.next === "light"}></span>
    <span class={`${icon("moon", { size: "sm" })} ${ui({ display: "inline-block" })}`} show={s.singleMode ? s.resolvedMode === "dark" : s.next === "dark"}></span>
    <span class={`${icon("monitor", { size: "sm" })} ${ui({ display: "inline-block" })}`} show={!s.singleMode && s.next === "system"}></span>
  </span>
  <span class={hide()}>{s.label}</span>
</button>
