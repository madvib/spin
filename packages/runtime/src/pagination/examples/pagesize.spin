<script lang="ts">
import { button } from "@spinjs/spin/primitives";
import { cx, ui } from "@spinjs/spin";
import { tokens } from "@spinjs/theme/tokens";
import { pagination } from "@spinjs/spin/machines";

const p = pagination({ count: 100, pageSize: 10, siblingCount: 1 });
</script>

<nav {...p.Root({ base: ui({ display: "flex", width: "full", flexWrap: "wrap", alignItems: "center", gap: tokens.spacing[6] }) })}>
  <div class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2], textStyle: "body", color: tokens.color.text_muted })}>
    <label for="pg-size">Rows per page</label>
    <div class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[1] })}>
      <button class={cx(button({ size: "sm" }), p.pageSize !== 10 ? ui({ backgroundColor: tokens.color.secondary, color: tokens.color.on_secondary, borderColor: tokens.color.border_control }) : "")} aria-pressed={p.pageSize === 10} on:click={() => p.setPageSize(10)}>10</button>
      <button class={cx(button({ size: "sm" }), p.pageSize !== 20 ? ui({ backgroundColor: tokens.color.secondary, color: tokens.color.on_secondary, borderColor: tokens.color.border_control }) : "")} aria-pressed={p.pageSize === 20} on:click={() => p.setPageSize(20)}>20</button>
      <button class={cx(button({ size: "sm" }), p.pageSize !== 50 ? ui({ backgroundColor: tokens.color.secondary, color: tokens.color.on_secondary, borderColor: tokens.color.border_control }) : "")} aria-pressed={p.pageSize === 50} on:click={() => p.setPageSize(50)}>50</button>
    </div>
  </div>
  <div class={ui({ textStyle: "body", color: tokens.color.text_muted })}
    data-range="">{p.pageRange.start + 1}-{p.pageRange.end} of {p.count}</div>
  <div class={ui({ display: "flex", flexWrap: "wrap", alignItems: "center", gap: tokens.spacing[1] })}>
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
  </div>
</nav>
