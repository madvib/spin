<script lang="ts">
import { toggleGroup } from "@spinjs/components/toggle-group";

const s = toggleGroup({
  items: [
    { value: "top-left", label: "Top left" },
    { value: "top-right", label: "Top right" },
    { value: "bottom-left", label: "Bottom left" },
    { value: "bottom-right", label: "Bottom right" },
  ],
  value: ["bottom-right"],
});
</script>

<div role="group" aria-label="Studio launcher corner" {...s.Root({ base: "flex flex-wrap gap-2" })}>
  <template for={s.getItems()} as={row} key={row.value}>
    <button
      data-corner={row.value}
      {...s.Item(row, {
        base: "row-sm whitespace-nowrap rounded-control border px-2 py-1 type-label cursor-pointer transition-colors duration-fast bg-secondary text-on-secondary",
        on: "border-primary",
      })}
    >
      <span>{row.label}</span>
    </button>
  </template>
</div>
