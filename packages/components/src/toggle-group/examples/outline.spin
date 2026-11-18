<script lang="ts">
import { toggleGroup } from "../toggle-group.presentation.ts";

const s = toggleGroup({
  items: [
    { "value": "day", "label": "Day" },
    { "value": "week", "label": "Week" },
    { "value": "month", "label": "Month" },
    { "value": "year", "label": "Year" },
  ],
  defaultValue: ["month"],
});
</script>

<div class="mx-auto flex w-full max-w-md justify-center">
  <div {...s.Root({ base: "inline-flex overflow-hidden border rounded-lg" })}>
    <template for={s.getItems()} as={row} key={row.value}>
      <button {...s.Item(row, {
        base: "bare border-r px-4 py-2 transition-all last:border-r-0 hover:bg-surface",
        on: "bg-surface-raised",
        off: "text-muted",
      })}>{row.label}</button>
    </template>
  </div>
</div>
