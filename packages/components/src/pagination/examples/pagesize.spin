<script lang="ts">
import { pagination } from "../pagination.presentation.ts";

const s = pagination({ count: 100, pageSize: 10, siblingCount: 1 });
</script>

<nav {...s.Root({ base: "flex w-full flex-wrap items-center gap-6" })}>
  <div class="flex items-center gap-2 type-body text-muted">
    <label for="pg-size">Rows per page</label>
    <div class="flex items-center gap-1">
      <button class={["s-sm", { "bg-secondary text-on-secondary border-control": s.pageSize !== 10 }]} aria-pressed={s.pageSize === 10} on:click={() => s.setPageSize(10)}>10</button>
      <button class={["s-sm", { "bg-secondary text-on-secondary border-control": s.pageSize !== 20 }]} aria-pressed={s.pageSize === 20} on:click={() => s.setPageSize(20)}>20</button>
      <button class={["s-sm", { "bg-secondary text-on-secondary border-control": s.pageSize !== 50 }]} aria-pressed={s.pageSize === 50} on:click={() => s.setPageSize(50)}>50</button>
    </div>
  </div>
  <div class="type-body text-muted"
    data-range="">{s.pageRange.start + 1}-{s.pageRange.end} of {s.count}</div>
  <div class="flex items-center gap-1">
    <button
      {...s.FirstTrigger({ base: "secondary icon s-sm disabled:opacity-40" })}
    ><span aria-hidden="true">«</span></button>
    <button
      {...s.PrevTrigger({ base: "secondary icon s-sm disabled:opacity-40" })}
    ><span aria-hidden="true">‹</span></button>
    <template for={s.getItems()} as={row} key={row.key}>
      <button
        {...s.Item(row, {
          base: "min-w-7 s-sm",
          notCurrent: "bg-secondary text-on-secondary border-control",
          hidden: "hidden",
        })}
      >{row.label}</button><span
        {...s.Ellipsis(row, {
          base: "grid h-7 min-w-7 place-items-center px-1 type-caption text-muted",
          hidden: "hidden",
        })}
      >{row.label}</span>
    </template>
    <button
      {...s.NextTrigger({ base: "secondary icon s-sm disabled:opacity-40" })}
    ><span aria-hidden="true">›</span></button>
    <button
      {...s.LastTrigger({ base: "secondary icon s-sm disabled:opacity-40" })}
    ><span aria-hidden="true">»</span></button>
  </div>
</nav>
