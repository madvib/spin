<script lang="ts">
import { toggleGroup } from "@spinjs/components/toggle-group";

const s = toggleGroup({
  items: [
    { value: "left", label: "Left" },
    { value: "right", label: "Right" },
  ],
  value: ["right"],
});
</script>

<div role="group" aria-label="Drawer edge" {...s.Root({ base: "row-sm gap-2" })}>
  <span class="text-muted">Drawer</span>
  <template for={s.getItems()} as={row} key={row.value}>
    <button
      data-edge={row.value}
      {...s.Item(row, {
        base: "row-sm whitespace-nowrap rounded-control border px-2 py-1 type-label cursor-pointer transition-colors duration-fast bg-secondary text-on-secondary",
        on: "border-primary",
      })}
    >
      <span class="inline-block icon-sm i-lucide-panel-left" aria-hidden="true" show={row.value === "left"}></span>
      <span class="inline-block icon-sm i-lucide-panel-right" aria-hidden="true" show={row.value === "right"}></span>
      <span>{row.label}</span>
    </button>
  </template>
</div>
