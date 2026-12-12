<script lang="ts">
import { ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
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

<div role="group" aria-label="Studio launcher corner" {...s.Root({ base: ui({ display: "flex", flexWrap: "wrap", gap: tokens.spacing[2] }) })}>
  <template for={s.getItems()} as={row} key={row.value}>
    <button
      data-corner={row.value}
      {...s.Item(row, {
        base: `${ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2], borderWidth: tokens.border.width, borderStyle: "solid", backgroundColor: tokens.color.secondary, cursor: "pointer", transitionDuration: tokens.motion.duration.fast, transitionProperty: "colors", paddingInline: tokens.spacing[2], paddingBlock: tokens.spacing[1], borderRadius: tokens.radius.control, whiteSpace: "nowrap", textStyle: "label", color: tokens.color.on_secondary })}`,
        on: ui({ borderColor: tokens.color.primary }),
      })}
    >
      <span>{row.label}</span>
    </button>
  </template>
</div>
