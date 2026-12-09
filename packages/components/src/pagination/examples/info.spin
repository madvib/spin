<script lang="ts">
import { button } from "@spinjs/components/primitives";
import { ui } from "@spinjs/components/styles";
import { tokens } from "spin/tokens";
import { pagination } from "../pagination.presentation.ts";

const s = pagination({
  count: 100,
  pageSize: 10,
  siblingCount: 1,
  page: 3,
});
</script>

<nav {...s.Root({ base: ui({ display: "flex", width: "full", flexWrap: "nowrap", alignItems: "center", gap: tokens.spacing[1], overflowX: "auto" }) })}>
  <button
    {...s.FirstTrigger({ base: `${button({ tone: "secondary", size: "sm" })} ${ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1, states: { disabled: { opacity: 0.4 } } })}` })}
  ><span aria-hidden="true">«</span></button>
  <button
    {...s.PrevTrigger({ base: `${button({ tone: "secondary", size: "sm" })} ${ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1, states: { disabled: { opacity: 0.4 } } })}` })}
  ><span aria-hidden="true">‹</span></button>
  <template for={s.getItems()} as={row} key={row.key}>
    <button
      {...s.Item(row, {
        base: `${button({ size: "sm" })} ${ui({ minWidth: tokens.spacing[7] })}`,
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
    {...s.NextTrigger({ base: `${button({ tone: "secondary", size: "sm" })} ${ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1, states: { disabled: { opacity: 0.4 } } })}` })}
  ><span aria-hidden="true">›</span></button>
  <button
    {...s.LastTrigger({ base: `${button({ tone: "secondary", size: "sm" })} ${ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1, states: { disabled: { opacity: 0.4 } } })}` })}
  ><span aria-hidden="true">»</span></button>
  <p
    class={ui({ marginLeft: tokens.spacing[2], flexShrink: 0, whiteSpace: "nowrap", color: tokens.color.text_muted })}>Page {s.page} of {s.totalPages}</p>
</nav>
