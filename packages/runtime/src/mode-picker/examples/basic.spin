<script lang="ts">
import { icon } from "@spinjs/spinnaret/runtime";
import { button, hide } from "@spinjs/runtime/primitives";
import { ui } from "@spinjs/runtime";
import { tokens } from "@spinjs/theme/tokens";
import { modePicker } from "@spinjs/runtime/mode-picker";

const s = modePicker({ defaultValue: "system" });
</script>

<button
  {...s.Trigger({
    base: `${button({ tone: "subtle", size: "sm" })} ${ui({ height: tokens.height.control_sm, width: tokens.height.control_sm, padding: 0 })}`,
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
