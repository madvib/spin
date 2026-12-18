<script lang="ts">
import { button } from "@spinjs/spin/primitives";
import { ui } from "@spinjs/spin";
import { tokens } from "@spinjs/theme/tokens";
import { pagination } from "@spinjs/spin/machines";

const p = pagination({
  count: 100,
  pageSize: 10,
  siblingCount: 1,
  page: 3,
});
</script>

<nav {...p.Root({ base: ui({ display: "flex", width: "full", flexWrap: "nowrap", alignItems: "center", gap: tokens.spacing[1], overflowX: "auto" }) })}>
  <button
    {...p.FirstTrigger({ base: `${button({ tone: "secondary", size: "sm" })} ${ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1, states: { disabled: { opacity: 0.4 } } })}` })}
  ><span aria-hidden="true">«</span></button>
  <button
    {...p.PrevTrigger({ base: `${button({ tone: "secondary", size: "sm" })} ${ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1, states: { disabled: { opacity: 0.4 } } })}` })}
  ><span aria-hidden="true">‹</span></button>
  <template for={p.getItems()} as={row} key={row.key}>
    <button
      {...p.Item(row, {
        base: `${button({ size: "sm" })} ${ui({ minWidth: tokens.spacing[7] })}`,
        notCurrent: ui({ backgroundColor: tokens.color.secondary, color: tokens.color.on_secondary, borderColor: tokens.color.border_control }),
        hidden: ui({ display: "none" }),
      })}
    >{row.label}</button><span
      {...p.Ellipsis(row, {
        base: ui({ display: "grid", height: tokens.spacing[7], minWidth: tokens.spacing[7], placeItems: "center", paddingInline: tokens.spacing[1], textStyle: "caption", color: tokens.color.text_muted }),
        hidden: ui({ display: "none" }),
      })}
    >{row.label}</span>
  </template>
  <button
    {...p.NextTrigger({ base: `${button({ tone: "secondary", size: "sm" })} ${ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1, states: { disabled: { opacity: 0.4 } } })}` })}
  ><span aria-hidden="true">›</span></button>
  <button
    {...p.LastTrigger({ base: `${button({ tone: "secondary", size: "sm" })} ${ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1, states: { disabled: { opacity: 0.4 } } })}` })}
  ><span aria-hidden="true">»</span></button>
  <p
    class={ui({ marginLeft: tokens.spacing[2], flexShrink: 0, whiteSpace: "nowrap", color: tokens.color.text_muted })}>Page {p.page} of {p.totalPages}</p>
</nav>
