<script lang="ts">
import { button } from "@spinjs/components/primitives";
import { ui } from "@spinjs/components/styles";
import { tokens } from "spin/tokens";
import { toggleGroup } from "../toggle-group.presentation.ts";

const s = toggleGroup({
  items: [{ "value": "left", "label": "Left" }, {
    "value": "center",
    "label": "Center",
  }, { "value": "right", "label": "Right" }],
  defaultValue: ["left"],
});
</script>

<div class={ui({ marginInline: "auto", display: "flex", width: "full", maxWidth: tokens.breakpoint.md, justifyContent: "center" })}>
  <div {...s.Root({
    base: ui({ display: "inline-flex", alignItems: "center", gap: tokens.spacing[1], borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[1] }),
    vertical: ui({ flexDirection: "column" }),
  })}>
    <template for={s.getItems()} as={row} key={row.value}>
      <button {...s.Item(row, {
        base: `${button({ tone: "bare" })} ${ui({ borderRadius: tokens.radius.md, paddingInline: tokens.spacing[3], paddingBlock: tokens.spacing[1], transitionProperty: "all", states: { hover: { backgroundColor: tokens.color.surface } } })}`,
        on: ui({ backgroundColor: tokens.color.surface, boxShadow: tokens.shadow.sm }),
        off: ui({ color: tokens.color.text_muted }),
        disabled: ui({ cursor: "not-allowed", opacity: 0.5 }),
      })}>{row.label}</button>
    </template>
  </div>
</div>
