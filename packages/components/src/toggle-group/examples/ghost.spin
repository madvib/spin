<script lang="ts">
import { toggleGroup } from "../toggle-group.presentation.ts";

const s = toggleGroup({
  items: [{ "value": "sm", "label": "S" }, { "value": "md", "label": "M" }, {
    "value": "lg",
    "label": "L",
  }, { "value": "xl", "label": "XL" }],
  defaultValue: ["md"],
});
</script>

<div class="mx-auto flex w-full max-w-md justify-center">
  <div {...s.Root({ base: "inline-flex items-center gap-1" })}>
    <template for={s.getItems()} as={row} key={row.value}>
      <button {...s.Item(row, {
        base: "bare rounded-md px-3 py-2 transition-all hover:bg-surface",
        on: "bg-surface-raised",
        off: "text-muted",
      })}>{row.label}</button>
    </template>
  </div>
</div>
