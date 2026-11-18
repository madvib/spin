<script lang="ts">
import { asyncList } from "../async-list.presentation.ts";

const s = asyncList({
  initialItems: [
    { "value": "ada", "label": "Ada Lovelace" },
    { "value": "grace", "label": "Grace Hopper" },
    { "value": "margaret", "label": "Margaret Hamilton" },
  ],
  load: async ({ filterText }) => {
    await new Promise((r) => setTimeout(r, 150));
    const all = [
      { "value": "ada", "label": "Ada Lovelace" },
      { "value": "grace", "label": "Grace Hopper" },
      { "value": "margaret", "label": "Margaret Hamilton" },
    ];
    const q = filterText.trim().toLowerCase();
    const items = q === ""
      ? all
      : all.filter((item) => item.label.toLowerCase().includes(q));
    return { items, cursor: null };
  },
  sortFn: ({ items, descriptor }) => {
    const sorted = [...items].sort((a, b) => {
      const la = typeof a === "object" && a !== null && "label" in a ? String(a.label) : "";
      const lb = typeof b === "object" && b !== null && "label" in b ? String(b.label) : "";
      return la.localeCompare(lb);
    });
    if (descriptor !== undefined && descriptor.direction === "descending") {
      sorted.reverse();
    }
    return { items: sorted };
  },
});
</script>
<div {...s.Root({ base: "w-64 max-w-full" })}>
  <div class="mb-2 flex flex-wrap items-center justify-between gap-2">
    <div class="flex items-center gap-1">
      <button
        aria-label="Sort ascending"
        {...s.SortTrigger({ column: "name", direction: "ascending" }, {
          base: "secondary s-sm",
        })}
      ><span aria-hidden="true">A</span><span class="i-lucide-arrow-right type-caption" aria-hidden="true"></span><span aria-hidden="true">Z</span></button>
      <button
        aria-label="Sort descending"
        {...s.SortTrigger({ column: "name", direction: "descending" }, {
          base: "secondary s-sm",
        })}
      ><span aria-hidden="true">Z</span><span class="i-lucide-arrow-right type-caption" aria-hidden="true"></span><span aria-hidden="true">A</span></button>
    </div>
    <div class="flex items-center gap-2">
      <input
        aria-label="Filter"
        {...s.FilterInput({ base: "s-sm w-36 transition-colors duration-fast ease-decelerate" })}
      />
      <button
        {...s.ClearFilter({
          base: "secondary s-sm",
          filled: "inline-flex",
        })}
      >Clear</button>
      <button
        {...s.Reload({
          base: "secondary s-sm",
          loading: "text-primary",
        })}
      >Reload</button>
    </div>
  </div>

  <div
    {...s.List({
      base: "relative max-h-60 overflow-y-auto rounded-lg border bg-surface-raised shadow-sm transition-shadow duration-fast ease-decelerate",
    })}
  >
    <div class="relative p-1">
      <div
        {...s.Progress({
          base: "pointer-events-none absolute inset-x-0 top-0 h-1 origin-left scale-x-0 rounded-full bg-primary transition-transform duration-fast ease-decelerate",
          loading: "scale-x-100",
          sorting: "scale-x-100",
        })}
      ></div>
      <template for={s.getRows()} as={row} key={row.value}>
        <div
          {...s.Item(row, {
            base: "flex items-center gap-2 rounded-md px-2 py-1 type-body transition-colors duration-fast ease-decelerate",
          })}
        >
          <span class="min-w-0 flex-1 truncate">{row.label}</span>
          <span class="type-caption text-muted tabular-nums">{row.value}</span>
        </div>
      </template>
      <span
        {...s.Empty({
          base: "px-2 py-6 text-center type-body text-muted transition-colors duration-fast ease-decelerate",
          empty: "block",
          notEmpty: "hidden",
        })}>Nothing loaded yet</span>
      <div {...s.Sentinel({ base: "h-[1px]" })}></div>
    </div>
  </div>

  <div class="mt-2 flex justify-center">
    <button
      {...s.LoadMore({
        base: "secondary s-sm",
        more: "inline-flex",
      })}
    >Load more</button>
  </div>

  <div
    {...s.Error({
      base: "mt-2 rounded-md border bg-surface px-3 py-2 type-body transition-colors duration-fast ease-decelerate",
      error: "block",
      idle: "hidden",
    })}
  >Something went wrong.</div>
</div>
