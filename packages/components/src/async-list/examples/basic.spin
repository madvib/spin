<script lang="ts">
import { asyncList } from "../async-list.presentation.ts";

const machine = asyncList({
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
    const label = (item) => String(item.label);
    const sorted = [...items].sort((a, b) =>
      label(a).localeCompare(label(b))
    );
    if (descriptor !== undefined && descriptor.direction === "descending") {
      sorted.reverse();
    }
    return { items: sorted };
  },
});
</script>
<div class="w-64 max-w-full" {...machine.getRootProps()}>
  <div class="mb-2 flex flex-wrap items-center justify-between gap-2">
    <div class="flex items-center gap-1">
      <button
        class="secondary s-sm"
        aria-label="Sort ascending"
        {...machine.getSortTriggerProps({ column: "name", direction: "ascending" })}
      ><span aria-hidden="true">A</span><span class="i-lucide-arrow-right type-caption" aria-hidden="true"></span><span aria-hidden="true">Z</span></button>
      <button
        class="secondary s-sm"
        aria-label="Sort descending"
        {...machine.getSortTriggerProps({ column: "name", direction: "descending" })}
      ><span aria-hidden="true">Z</span><span class="i-lucide-arrow-right type-caption" aria-hidden="true"></span><span aria-hidden="true">A</span></button>
    </div>
    <div class="flex items-center gap-2">
      <input
        class="s-sm w-36 transition-colors duration-fast ease-decelerate"
        aria-label="Filter"
        {...machine.getFilterInputProps()}
      />
      <button
        class={["secondary s-sm", { "inline-flex": machine.filterText.length > 0, "hidden": machine.filterText.length === 0 }]}
        {...machine.getClearFilterProps()}
      >Clear</button>
      <button
        class={["secondary s-sm", { "text-primary": machine.state === "loading" }]}
        {...machine.getReloadProps()}
      >Reload</button>
    </div>
  </div>

  <div
    class="relative max-h-60 overflow-y-auto rounded-lg border bg-surface-raised shadow-sm transition-shadow duration-fast ease-decelerate"
    {...machine.getListProps()}
  >
    <div class="relative p-1">
      <div
        class={["pointer-events-none absolute inset-x-0 top-0 h-1 origin-left scale-x-0 rounded-full bg-primary transition-transform duration-fast ease-decelerate", { "scale-x-100": machine.state === "loading" || machine.state === "sorting" }]}
        {...machine.getProgressProps()}
      ></div>
      <template for={machine.getRows()} as={row} key={row.value}>
        <div
          class="flex items-center gap-2 rounded-md px-2 py-1 type-body transition-colors duration-fast ease-decelerate"
          {...machine.getItemProps(row)}
        >
          <span class="min-w-0 flex-1 truncate">{row.label}</span>
          <span class="type-caption text-muted tabular-nums">{row.value}</span>
        </div>
      </template>
      <span
        class={["px-2 py-6 text-center type-body text-muted transition-colors duration-fast ease-decelerate", { "block": machine.empty, "hidden": !machine.empty }]}
        {...machine.getEmptyProps()}>Nothing loaded yet</span>
      <div class="h-[1px]" {...machine.getSentinelProps()}></div>
    </div>
  </div>

  <div class="mt-2 flex justify-center">
    <button
      class={["secondary s-sm", { "inline-flex": machine.hasMore, "hidden": !machine.hasMore }]}
      {...machine.getLoadMoreProps()}
    >Load more</button>
  </div>

  <div
    class={["mt-2 rounded-md border bg-surface px-3 py-2 type-body transition-colors duration-fast ease-decelerate", { "block": machine.error !== undefined, "hidden": machine.error === undefined }]}
    {...machine.getErrorProps()}
  >Something went wrong.</div>
</div>
