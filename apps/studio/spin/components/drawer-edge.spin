<script lang="ts">
import { toggleGroup } from "@spinjs/components/toggle-group";

const machine = toggleGroup({
  items: [
    { value: "left", label: "Left" },
    { value: "right", label: "Right" },
  ],
  value: ["right"],
});
</script>

<div class="row-sm gap-2" role="group" aria-label="Drawer edge" {...machine.getRootProps()}>
  <span class="text-muted">Drawer</span>
  <template for={machine.getItems()} as={row} key={row.value}>
    <button
      class={["row-sm whitespace-nowrap rounded-control border px-2 py-1 type-label cursor-pointer transition-colors duration-fast bg-secondary text-on-secondary", { "border-primary": machine.value.includes(row.value) }]}
      data-edge={row.value}
      {...machine.getItemProps(row)}
    >
      <span class="inline-block icon-sm i-lucide-panel-left" aria-hidden="true" show={row.value === "left"}></span>
      <span class="inline-block icon-sm i-lucide-panel-right" aria-hidden="true" show={row.value === "right"}></span>
      <span>{row.label}</span>
    </button>
  </template>
</div>
