<script lang="ts">
import { button } from "@spinjs/components/primitives";
import { ui } from "@spinjs/components/styles";
import { tokens } from "spin/tokens";
import { toggleGroup } from "../toggle-group.presentation.ts";

const s = toggleGroup({
  items: [{ "value": "sm", "label": "S" }, { "value": "md", "label": "M" }, {
    "value": "lg",
    "label": "L",
  }, { "value": "xl", "label": "XL" }],
  defaultValue: ["md"],
});
</script>

<div class={ui({ marginInline: "auto", display: "flex", width: "full", maxWidth: tokens.breakpoint.md, justifyContent: "center" })}>
  <div {...s.Root({ base: ui({ display: "inline-flex", alignItems: "center", gap: tokens.spacing[1] }) })}>
    <template for={s.getItems()} as={row} key={row.value}>
      <button {...s.Item(row, {
        base: `${button({ tone: "bare" })} ${ui({ borderRadius: tokens.radius.md, paddingInline: tokens.spacing[3], paddingBlock: tokens.spacing[2], transitionProperty: "all", states: { hover: { backgroundColor: tokens.color.surface } } })}`,
        on: ui({ backgroundColor: tokens.color.surface_raised }),
        off: ui({ color: tokens.color.text_muted }),
      })}>{row.label}</button>
    </template>
  </div>
</div>
