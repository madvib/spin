<script lang="ts">
import { button } from "@spinjs/components/primitives";
import { cx, ui } from "@spinjs/components/styles";
import { tokens } from "spin/tokens";
import { pagination } from "../pagination.presentation.ts";

const s = pagination({ count: 100, pageSize: 10, siblingCount: 1 });
</script>

<nav {...s.Root({ base: ui({ display: "flex", width: "full", flexWrap: "wrap", alignItems: "center", gap: tokens.spacing[6] }) })}>
  <div class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2], textStyle: "body", color: tokens.color.text_muted })}>
    <label for="pg-size">Rows per page</label>
    <div class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[1] })}>
      <button class={cx(button({ size: "sm" }), s.pageSize !== 10 ? ui({ backgroundColor: tokens.color.secondary, color: tokens.color.on_secondary, borderColor: tokens.color.border_control }) : "")} aria-pressed={s.pageSize === 10} on:click={() => s.setPageSize(10)}>10</button>
      <button class={cx(button({ size: "sm" }), s.pageSize !== 20 ? ui({ backgroundColor: tokens.color.secondary, color: tokens.color.on_secondary, borderColor: tokens.color.border_control }) : "")} aria-pressed={s.pageSize === 20} on:click={() => s.setPageSize(20)}>20</button>
      <button class={cx(button({ size: "sm" }), s.pageSize !== 50 ? ui({ backgroundColor: tokens.color.secondary, color: tokens.color.on_secondary, borderColor: tokens.color.border_control }) : "")} aria-pressed={s.pageSize === 50} on:click={() => s.setPageSize(50)}>50</button>
    </div>
  </div>
  <div class={ui({ textStyle: "body", color: tokens.color.text_muted })}
    data-range="">{s.pageRange.start + 1}-{s.pageRange.end} of {s.count}</div>
  <div class={ui({ display: "flex", flexWrap: "wrap", alignItems: "center", gap: tokens.spacing[1] })}>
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
  </div>
</nav>
