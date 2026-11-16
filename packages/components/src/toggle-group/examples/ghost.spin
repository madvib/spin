<script lang="ts">
import { toggleGroup } from "../toggle-group.presentation.ts";

const machine = toggleGroup({
  items: [{ "value": "sm", "label": "S" }, { "value": "md", "label": "M" }, {
    "value": "lg",
    "label": "L",
  }, { "value": "xl", "label": "XL" }],
  defaultValue: ["md"],
});
</script>

<div class="mx-auto flex w-full max-w-md justify-center">
  <div class="inline-flex items-center gap-1" {...machine.getRootProps()}>
    <template for={machine.getItems()} as={row} key={row.value}>
      <button
        class="bare rounded-md px-3 py-2 transition-all hover:bg-surface"
        {...machine.getItemProps(row)}
      >{row.label}</button>
    </template>
  </div>
</div>

<style>
[data-part="item"][data-state="on"] {
  @apply bg-surface-raised;
}

[data-part="item"][data-state="off"] {
  @apply text-muted;
}
</style>
