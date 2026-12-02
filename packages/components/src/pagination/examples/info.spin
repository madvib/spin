<script lang="ts">
import { pagination } from "../pagination.presentation.ts";

const s = pagination({
  count: 100,
  pageSize: 10,
  siblingCount: 1,
  page: 3,
});
</script>

<nav {...s.Root({ base: "flex w-full flex-nowrap items-center gap-1 overflow-x-auto" })}>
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
  <p
    class="ml-2 shrink-0 whitespace-nowrap text-muted">Page {s.page} of {s.totalPages}</p>
</nav>
