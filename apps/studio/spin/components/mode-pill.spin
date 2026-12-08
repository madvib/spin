<script lang="ts">
import { ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
import { modePicker } from "@spinjs/components/mode-picker";
const s = modePicker({ syncDocument: false, hideWhenSingle: false });
</script>

<span {...s.Root({ base: ui({ display: "inline-flex", alignItems: "center" }) })}>
<button
  data-testid="mode-button"
  {...s.Trigger({ base: `button-bare ${ui({ display: "inline-flex", height: tokens.spacing[8], flexShrink: 0, alignItems: "center", gap: tokens.spacing[2], borderStartStartRadius: tokens.radius.full, borderEndStartRadius: tokens.radius.full, borderWidth: 0, paddingInline: tokens.spacing[3], color: tokens.color.text_muted, transitionProperty: "colors", states: { hover: { backgroundColor: tokens.color.surface_sunken }, disabled: { backgroundColor: "transparent", opacity: 0.5 } } })}` })}>
>
  <span {...s.Icon({ base: ui({ display: "inline-flex", height: tokens.spacing[4], width: tokens.spacing[4], alignItems: "center", justifyContent: "center" }) })}>
    <span class="inline-block i-lucide-sun h-4 w-4" show={s.next === "light"}></span>
    <span class="inline-block i-lucide-moon h-4 w-4" show={s.next === "dark"}></span>
    <span class="inline-block i-lucide-monitor h-4 w-4" show={s.next === "system"}></span>
  </span>
  <span {...s.Label({ base: ui({ display: { base: "none", sm: "inline" }, whiteSpace: "nowrap", textTransform: "capitalize", textStyle: "caption" }) })}>{s.singleMode ? s.resolvedMode : s.value}</span>
</button>
</span>
