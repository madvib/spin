<script lang="ts">
import { icon } from "studio-ui/icons";
import { cx, ui } from "@spinjs/spinnaret/runtime";
import { button } from "@spinjs/primitives";
import { tokens } from "studio-ui/tokens";
import { modePicker } from "@spinjs/spin/machines";
const mode = modePicker({ syncDocument: false, hideWhenSingle: false });
</script>

<span {...mode.Root({ base: ui({ display: "inline-flex", alignItems: "center" }) })}>
<button
  data-testid="mode-button"
  {...mode.Trigger({ base: `${button({ tone: "bare" })} ${ui({ display: "inline-flex", height: tokens.spacing[8], flexShrink: 0, alignItems: "center", gap: tokens.spacing[2], borderStartStartRadius: tokens.radius.full, borderEndStartRadius: tokens.radius.full, borderWidth: 0, paddingInline: tokens.spacing[3], backgroundColor: "transparent", textStyle: "caption", color: tokens.color.text_muted, transitionProperty: "colors", states: { hover: { backgroundColor: tokens.color.surface_sunken }, disabled: { backgroundColor: "transparent", opacity: 0.5 } } })}` })}>
  <span {...mode.Icon({ base: ui({ display: "inline-flex", height: tokens.spacing[4], width: tokens.spacing[4], alignItems: "center", justifyContent: "center" }) })}>
    <span class={cx(icon("sun", { size: "sm" }), "inline-block")} show={mode.next === "light"}></span>
    <span class={cx(icon("moon", { size: "sm" }), "inline-block")} show={mode.next === "dark"}></span>
    <span class={cx(icon("monitor", { size: "sm" }), "inline-block")} show={mode.next === "system"}></span>
  </span>
  <span {...mode.Label({ base: ui({ display: { base: "none", sm: "inline" }, whiteSpace: "nowrap", textTransform: "capitalize", textStyle: "caption" }) })}>{mode.singleMode ? mode.resolvedMode : mode.value}</span>
</button>
</span>
