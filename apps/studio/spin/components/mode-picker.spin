<script lang="ts">
import { icon } from "studio-ui/icons";
import { inset, pct, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "studio-ui/tokens";
import { button } from "studio-ui/primitives";
import { modePicker } from "@spinjs/spin/machines";

const mode = modePicker({ syncDocument: false, hideWhenSingle: false });
</script>

<span {...mode.Root()}>
<button
  data-testid="mode-button"
  {...mode.Trigger({ base: `${button({ tone: "bare" })} ${ui({ display: "inline-flex", height: tokens.spacing[8], width: tokens.spacing[8], alignItems: "center", justifyContent: "center", borderRadius: tokens.radius.md, color: tokens.color.text_muted, transitionProperty: "colors", states: { hover: { backgroundColor: tokens.color.surface } } })}` })}
>
  <span {...mode.Icon({ base: ui({ display: "inline-flex", height: tokens.spacing[4], width: tokens.spacing[4], alignItems: "center", justifyContent: "center" }) })}>
    <span class={`${icon("sun", { size: "sm" })} ${ui({ display: "inline-block" })}`} show={mode.next === "light"}></span>
    <span class={`${icon("moon", { size: "sm" })} ${ui({ display: "inline-block" })}`} show={mode.next === "dark"}></span>
    <span class={`${icon("monitor", { size: "sm" })} ${ui({ display: "inline-block" })}`} show={mode.next === "system"}></span>
  </span>
  <span class={ui({ position: "absolute", width: 1, height: 1, overflow: "hidden", whiteSpace: "nowrap", clipPath: inset(pct(50)) })}>{mode.label}</span>
</button>
</span>
