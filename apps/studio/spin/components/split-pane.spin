<script lang="ts">
import { ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
import { splitter } from "@spinjs/components/splitter";

const s = splitter({
  panels: '[{"id":"primary","minSize":25},{"id":"secondary","minSize":25}]',
  size: "[56, 44]",
});
</script>

<div {...s.Root({ base: ui({ display: "flex", height: "full", minHeight: 0, flex: 1, width: "full", gap: tokens.spacing[2] }) })}>
  <template for={s.getItems()} as={row} key={row.id}>
    <div
      show={row.type === "panel"}
      {...s.Item(row, { base: ui({ display: "flex", height: "full", minHeight: 0, minWidth: 0, flexDirection: "column" }) })}
    >
      <slot name={row.id}></slot>
    </div>
    <div
      show={row.type === "handle"}
      {...s.Item(row, {
        base: ui({ display: "grid", width: tokens.spacing[2], flexShrink: 0, cursor: "col-resize", placeItems: "center", borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, borderStyle: "solid", borderColor: "transparent", backgroundColor: "transparent", transitionProperty: "colors", states: { hover: { backgroundColor: tokens.color.surface_sunken } } }),
      })}
    >
      <span {...s.ItemIndicator(row, { base: ui({ display: "block", height: tokens.spacing[8], width: tokens.spacing[1], borderRadius: tokens.radius.full, backgroundColor: tokens.color.border_strong }) })}></span>
    </div>
  </template>
</div>
