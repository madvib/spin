<script lang="ts">
import { button, field } from "@spinjs/components/primitives";
import { ui } from "@spinjs/components/styles";
import { tokens } from "spin/tokens";
import { pagination } from "../pagination.presentation.ts";

const s = pagination({ count: 100, pageSize: 10, siblingCount: 1 });
</script>

<nav {...s.Root({ base: ui({ display: "flex", width: "full", flexWrap: "wrap", alignItems: "center", justifyContent: "between", gap: tokens.spacing[3] }) })}>
  <div class={ui({ textStyle: "body", color: tokens.color.text_muted })}>Page {s.page} of {s.totalPages}</div>
  <div class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[1] })}>
    <button
      {...s.FirstTrigger({ base: `${button({ tone: "secondary", size: "sm" })} ${ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1, states: { disabled: { opacity: 0.4 } } })}` })}
    ><span aria-hidden="true">«</span></button>
    <button
      {...s.PrevTrigger({ base: `${button({ tone: "secondary", size: "sm" })} ${ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1, states: { disabled: { opacity: 0.4 } } })}` })}
    ><span aria-hidden="true">‹</span></button>
    <select
      class={`${field({})} ${ui({ height: tokens.spacing[7], minWidth: tokens.spacing[20] })}`}
      aria-label="Go to page"
      on:change={(event) => s.setPage(Number(event.target.value))}
    >
      <template for={s.pageOptions} as={row} key={row.key}>
        <option value={row.value} selected={row.value === s.page}>{row.label}</option>
      </template>
    </select>
    <button
      {...s.NextTrigger({ base: `${button({ tone: "secondary", size: "sm" })} ${ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1, states: { disabled: { opacity: 0.4 } } })}` })}
    ><span aria-hidden="true">›</span></button>
    <button
      {...s.LastTrigger({ base: `${button({ tone: "secondary", size: "sm" })} ${ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1, states: { disabled: { opacity: 0.4 } } })}` })}
    ><span aria-hidden="true">»</span></button>
  </div>
</nav>
