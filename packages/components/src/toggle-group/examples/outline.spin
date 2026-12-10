<script lang="ts">
import { ui } from "@spinjs/components/styles";
import { tokens } from "spin/tokens";
import { toggleGroup } from "../toggle-group.presentation.ts";

const s = toggleGroup({
  items: [
    { "value": "day", "label": "Day" },
    { "value": "week", "label": "Week" },
    { "value": "month", "label": "Month" },
    { "value": "year", "label": "Year" },
  ],
  defaultValue: ["month"],
});
</script>

<div class={ui({ marginInline: "auto", display: "flex", width: "full", maxWidth: tokens.breakpoint.md, justifyContent: "center" })}>
  <div {...s.Root({ base: ui({ display: "inline-flex", overflow: "hidden", borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, borderRadius: tokens.radius.lg }) })}>
    <template for={s.getItems()} as={row} key={row.value}>
      <button {...s.Item(row, {
        base: ui({ backgroundColor: "transparent", boxShadow: "none", color: "inherit", fontWeight: "normal", letterSpacing: "normal", textTransform: "none", minHeight: 0, cursor: "pointer", borderTopWidth: 0, borderBottomWidth: 0, borderLeftWidth: 0, borderRightWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, paddingInline: tokens.spacing[4], paddingBlock: tokens.spacing[2], transitionProperty: "all", states: { last: { borderRightWidth: 0 }, hover: { backgroundColor: tokens.color.surface } } }),
        on: ui({ backgroundColor: tokens.color.surface_raised }),
        off: ui({ color: tokens.color.text_muted }),
      })}>{row.label}</button>
    </template>
  </div>
</div>
