<script lang="ts">
import { toggleGroup } from "../toggle-group.presentation.ts";

const s = toggleGroup({
  items: [{ "value": "grid", "label": "Grid" }, {
    "value": "list",
    "label": "List",
  }, { "value": "calendar", "label": "Calendar" }],
  defaultValue: ["grid"],
});
</script>

<div class="mx-auto flex w-full max-w-md justify-center">
  <div {...s.Root({
    base: "inline-flex items-center gap-1 rounded-lg border bg-surface-raised p-1",
    vertical: "flex-col",
  })}>
    <template for={s.getItems()} as={row} key={row.value}>
      <button {...s.Item(row, {
        base: "bare flex items-center gap-2 rounded-md px-3 py-1 transition-all hover:bg-surface",
        on: "bg-surface shadow-sm",
        off: "text-muted",
        disabled: "cursor-not-allowed opacity-50",
      })}><span aria-hidden="true"><span show={row.value === "grid"} class="inline-block i-lucide-layout-grid type-body"></span><span show={row.value === "list"} class="inline-block i-lucide-list type-body"></span><span show={row.value === "calendar"} class="inline-block i-lucide-calendar type-body"></span></span>{row.label}</button>
    </template>
  </div>
</div>
