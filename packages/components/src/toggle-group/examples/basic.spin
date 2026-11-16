<script lang="ts">
import { toggleGroup } from "../toggle-group.presentation.ts";

const machine = toggleGroup({
  items: [{ "value": "left", "label": "Left" }, {
    "value": "center",
    "label": "Center",
  }, { "value": "right", "label": "Right" }],
  defaultValue: ["left"],
});
</script>

<div class="mx-auto flex w-full max-w-md justify-center">
  <div
    class="inline-flex items-center gap-1 rounded-lg border bg-surface-raised p-1"
    {...machine.getRootProps()}
  >
    <template for={machine.getItems()} as={row} key={row.value}>
      <button
        class="bare rounded-md px-3 py-1 transition-all hover:bg-surface"
        {...machine.getItemProps(row)}
      >{row.label}</button>
    </template>
  </div>
</div>

<style>
[data-part="root"][data-orientation="vertical"] {
  @apply flex-col;
}

[data-part="item"][data-state="on"] {
  @apply bg-surface shadow-sm;
}

[data-part="item"][data-state="off"] {
  @apply text-muted;
}

[data-part="item"][data-disabled] {
  @apply cursor-not-allowed opacity-50;
}
</style>
