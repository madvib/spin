<script lang="ts">
import { icon } from "spin/icons";
import { cx, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
import { toggleGroup } from "@spinjs/components/toggle-group";
const s = toggleGroup({
  items: [
    { value: "left", label: "Left" },
    { value: "right", label: "Right" },
  ],
  value: ["right"],
});
</script>

<div role="group" aria-label="Drawer edge" {...s.Root({ base: ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] }) })}>
  <span class="text-muted">Drawer</span>
  <template for={s.getItems()} as={row} key={row.value}>
    <button
      data-edge={row.value}
      {...s.Item(row, {
        base: `whitespace-nowrap rounded-control border px-2 py-1 type-label cursor-pointer transition-colors duration-fast bg-secondary text-on-secondary ${ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] })}`,
        on: "border-primary",
      })}
    >
      <span class={cx(icon("panel-left", { size: "sm" }), "inline-block")} aria-hidden="true" show={row.value === "left"}></span>
      <span class={cx(icon("panel-right", { size: "sm" }), "inline-block")} aria-hidden="true" show={row.value === "right"}></span>
      <span>{row.label}</span>
    </button>
  </template>
</div>
