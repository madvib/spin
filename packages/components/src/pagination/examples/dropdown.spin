<script lang="ts">
import { pagination } from "../pagination.presentation.ts";

const s = pagination({ count: 100, pageSize: 10, siblingCount: 1 });
</script>

<nav {...s.Root({ base: "flex w-full flex-wrap items-center justify-between gap-3" })}>
  <div class="type-body text-muted">Page {s.page} of {s.totalPages}</div>
  <div class="flex items-center gap-1">
    <button
      {...s.FirstTrigger({ base: "secondary icon s-sm disabled:opacity-40" })}
    ><span aria-hidden="true">«</span></button>
    <button
      {...s.PrevTrigger({ base: "secondary icon s-sm disabled:opacity-40" })}
    ><span aria-hidden="true">‹</span></button>
    <select
      class="h-7 min-w-20"
      aria-label="Go to page"
      on:change={(event) => s.setPage(Number(event.target.value))}
    >
      <template for={s.pageOptions} as={row} key={row.key}>
        <option value={row.value} selected={row.value === s.page}>{row.label}</option>
      </template>
    </select>
    <button
      {...s.NextTrigger({ base: "secondary icon s-sm disabled:opacity-40" })}
    ><span aria-hidden="true">›</span></button>
    <button
      {...s.LastTrigger({ base: "secondary icon s-sm disabled:opacity-40" })}
    ><span aria-hidden="true">»</span></button>
  </div>
</nav>
