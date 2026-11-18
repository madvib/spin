<script lang="ts">
import { pagination } from "../pagination.presentation.ts";

const s = pagination({ count: 100, pageSize: 10, siblingCount: 1 });
</script>

<nav {...s.Root({ base: "flex w-full flex-wrap items-center gap-3" })}>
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
  <div class="flex items-center gap-1" data-jump="">
    <input type="number" class="w-16 tabular-nums" min="1" value="1" aria-label="Go to page" />
    <button type="button" class="secondary s-sm" data-go="">Go</button>
  </div>
</nav>
