<script lang="ts">
import { button, field } from "@spinjs/spin/primitives";
import { ui } from "@spinjs/spin";
import { tokens } from "@spinjs/theme/tokens";
import { pagination } from "@spinjs/spin/machines";

const p = pagination({ count: 100, pageSize: 10, siblingCount: 1 });
</script>

<nav {...p.Root({ base: ui({ display: "flex", width: "full", flexWrap: "wrap", alignItems: "center", justifyContent: "between", gap: tokens.spacing[3] }) })}>
  <div class={ui({ textStyle: "body", color: tokens.color.text_muted })}>Page {p.page} of {p.totalPages}</div>
  <div class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[1] })}>
    <button
      {...p.FirstTrigger({ base: `${button({ tone: "secondary", size: "sm" })} ${ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1, states: { disabled: { opacity: 0.4 } } })}` })}
    ><span aria-hidden="true">«</span></button>
    <button
      {...p.PrevTrigger({ base: `${button({ tone: "secondary", size: "sm" })} ${ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1, states: { disabled: { opacity: 0.4 } } })}` })}
    ><span aria-hidden="true">‹</span></button>
    <select
      class={`${field({})} ${ui({ height: tokens.spacing[7], minWidth: tokens.spacing[20] })}`}
      aria-label="Go to page"
      on:change={(event) => p.setPage(Number(event.target.value))}
    >
      <template for={p.pageOptions} as={row} key={row.key}>
        <option value={row.value} selected={row.value === p.page}>{row.label}</option>
      </template>
    </select>
    <button
      {...p.NextTrigger({ base: `${button({ tone: "secondary", size: "sm" })} ${ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1, states: { disabled: { opacity: 0.4 } } })}` })}
    ><span aria-hidden="true">›</span></button>
    <button
      {...p.LastTrigger({ base: `${button({ tone: "secondary", size: "sm" })} ${ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1, states: { disabled: { opacity: 0.4 } } })}` })}
    ><span aria-hidden="true">»</span></button>
  </div>
</nav>
