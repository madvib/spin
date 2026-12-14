<script lang="ts">
import { icon } from "studio-ui/icons";
import { cx, ui } from "@spinjs/spinnaret/runtime";
import { button } from "@spinjs/primitives";
import { tokens } from "@spinjs/theme/tokens";
import { modePicker } from "@spinjs/runtime/mode-picker";
const s = modePicker({ syncDocument: false, hideWhenSingle: false });
</script>

<span {...s.Root({ base: ui({ display: "inline-flex", alignItems: "center" }) })}>
<button
  data-testid="mode-button"
  {...s.Trigger({ base: `${button({ tone: "bare" })} ${ui({ display: "inline-flex", height: tokens.spacing[8], flexShrink: 0, alignItems: "center", gap: tokens.spacing[2], borderStartStartRadius: tokens.radius.full, borderEndStartRadius: tokens.radius.full, borderWidth: 0, paddingInline: tokens.spacing[3], backgroundColor: "transparent", textStyle: "caption", color: tokens.color.text_muted, transitionProperty: "colors", states: { hover: { backgroundColor: tokens.color.surface_sunken }, disabled: { backgroundColor: "transparent", opacity: 0.5 } } })}` })}>
  <span {...s.Icon({ base: ui({ display: "inline-flex", height: tokens.spacing[4], width: tokens.spacing[4], alignItems: "center", justifyContent: "center" }) })}>
    <span class={cx(icon("sun", { size: "sm" }), "inline-block")} show={s.next === "light"}></span>
    <span class={cx(icon("moon", { size: "sm" }), "inline-block")} show={s.next === "dark"}></span>
    <span class={cx(icon("monitor", { size: "sm" }), "inline-block")} show={s.next === "system"}></span>
  </span>
  <span {...s.Label({ base: ui({ display: { base: "none", sm: "inline" }, whiteSpace: "nowrap", textTransform: "capitalize", textStyle: "caption" }) })}>{s.singleMode ? s.resolvedMode : s.value}</span>
</button>
</span>
