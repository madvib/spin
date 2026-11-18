<script lang="ts">
import { toggleGroup } from "../toggle-group.presentation.ts";

const s = toggleGroup({
  items: [{ "value": "left", "label": "Left" }, {
    "value": "center",
    "label": "Center",
  }, { "value": "right", "label": "Right" }],
  defaultValue: ["left"],
});
</script>

<div class="mx-auto flex w-full max-w-md justify-center">
  <div {...s.Root({
    base: "inline-flex items-center gap-1 rounded-lg border bg-surface-raised p-1",
    vertical: "flex-col",
  })}>
    <template for={s.getItems()} as={row} key={row.value}>
      <button {...s.Item(row, {
        base: "bare rounded-md px-3 py-1 transition-all hover:bg-surface",
        on: "bg-surface shadow-sm",
        off: "text-muted",
        disabled: "cursor-not-allowed opacity-50",
      })}>{row.label}</button>
    </template>
  </div>
</div>
