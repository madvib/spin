<script lang="ts">
import { toggleGroup } from "../toggle-group.presentation.ts";

const machine = toggleGroup({
  items: [{ "value": "bold", "label": "Bold" }, {
    "value": "italic",
    "label": "Italic",
  }, { "value": "underline", "label": "Underline" }],
  multiple: true,
  defaultValue: ["bold"],
});
</script>

<div class="mx-auto flex w-full max-w-md justify-center">
  <div
    class="inline-flex items-center gap-1 rounded-lg border bg-surface-raised p-2"
    {...machine.getRootProps()}>
    <template for={machine.getItems()} as={row} key={row.value}>
      <button
        class="bare rounded-md p-2 transition-all hover:bg-surface"
        {...machine.getItemProps(row)}
      ><span aria-hidden="true"><span show={row.value === "bold"} class="inline-block i-lucide-bold type-body"></span><span show={row.value === "italic"} class="inline-block i-lucide-italic type-body"></span><span show={row.value === "underline"} class="inline-block i-lucide-underline type-body"></span></span></button>
    </template>
  </div>
</div>

<style>
[data-part="item"][data-state="on"] {
  @apply bg-surface shadow-sm;
}

[data-part="item"][data-state="off"] {
  @apply text-muted;
}
</style>
