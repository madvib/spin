<script lang="ts">
import { icon } from "studio-ui/icons";
import { cx, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
import { toggleGroup } from "@spinjs/runtime/toggle-group";
const s = toggleGroup({
  items: [
    { value: "left", label: "Left" },
    { value: "right", label: "Right" },
  ],
  value: ["right"],
});
</script>

<div role="group" aria-label="Drawer edge" {...s.Root({ base: ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] }) })}>
  <span class={ui({ color: tokens.color.text_muted })}>Drawer</span>
  <template for={s.getItems()} as={row} key={row.value}>
    <button
      data-edge={row.value}
      {...s.Item(row, {
        base: `${ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2], borderWidth: tokens.border.width, borderStyle: "solid", backgroundColor: tokens.color.secondary, cursor: "pointer", transitionDuration: tokens.motion.duration.fast, transitionProperty: "colors", paddingInline: tokens.spacing[2], paddingBlock: tokens.spacing[1], borderRadius: tokens.radius.control, whiteSpace: "nowrap", textStyle: "label", color: tokens.color.on_secondary })}`,
        on: ui({ borderColor: tokens.color.primary }),
      })}
    >
      <span class={cx(icon("panel-left", { size: "sm" }), "inline-block")} aria-hidden="true" show={row.value === "left"}></span>
      <span class={cx(icon("panel-right", { size: "sm" }), "inline-block")} aria-hidden="true" show={row.value === "right"}></span>
      <span>{row.label}</span>
    </button>
  </template>
</div>
