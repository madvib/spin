<script lang="ts">
import { ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
import { pagination } from "../pagination.presentation.ts";

const s = pagination({ count: 100, pageSize: 10, siblingCount: 1 });
</script>

<nav {...s.Root({ base: ui({ display: "flex", width: "full", flexWrap: "wrap", alignItems: "center", gap: tokens.spacing[3] }) })}>
  <button
    {...s.FirstTrigger({ base: `button-secondary button-icon-only button-sm ${ui({ states: { disabled: { opacity: 0.4 } } })}` })}
  ><span aria-hidden="true">«</span></button>
  <button
    {...s.PrevTrigger({ base: `button-secondary button-icon-only button-sm ${ui({ states: { disabled: { opacity: 0.4 } } })}` })}
  ><span aria-hidden="true">‹</span></button>
  <template for={s.getItems()} as={row} key={row.key}>
    <button
      {...s.Item(row, {
        base: `button-sm ${ui({ minWidth: tokens.spacing[7] })}`,
        notCurrent: ui({ backgroundColor: tokens.color.secondary, color: tokens.color.on_secondary, borderColor: tokens.color.border_control }),
        hidden: ui({ display: "none" }),
      })}
    >{row.label}</button><span
      {...s.Ellipsis(row, {
        base: ui({ display: "grid", height: tokens.spacing[7], minWidth: tokens.spacing[7], placeItems: "center", paddingInline: tokens.spacing[1], textStyle: "caption", color: tokens.color.text_muted }),
        hidden: ui({ display: "none" }),
      })}
    >{row.label}</span>
  </template>
  <button
    {...s.NextTrigger({ base: `button-secondary button-icon-only button-sm ${ui({ states: { disabled: { opacity: 0.4 } } })}` })}
  ><span aria-hidden="true">›</span></button>
  <button
    {...s.LastTrigger({ base: `button-secondary button-icon-only button-sm ${ui({ states: { disabled: { opacity: 0.4 } } })}` })}
  ><span aria-hidden="true">»</span></button>
  <div class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[1] })} data-jump="">
    <input type="number" class={ui({ width: tokens.spacing[16], fontVariantNumeric: "tabular-nums" })} min="1" value="1" aria-label="Go to page" />
    <button type="button" class="button-secondary button-sm" data-go="">Go</button>
  </div>
</nav>
