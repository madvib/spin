<script lang="ts">
import { ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "minimal-ui/tokens";
import { button } from "minimal-ui/primitives";
import { tabs } from "@spinjs/spin/machines";

const tabList = tabs({
  items: [
    { value: "preview", label: "Preview" },
    { value: "code", label: "Code" },
  ],
  defaultValue: "preview",
});
</script>

<div {...tabList.Root({ base: ui({ display: "inline-flex", flexShrink: 0 }) })}>
  <div {...tabList.List({ base: ui({ display: "inline-flex", alignItems: "center", gap: tokens.spacing[1], borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface, padding: tokens.spacing[1] }) })}>
    <template for={tabList.items} as={row} key={row.value}>
      <button {...tabList.Trigger(row, {
        base: `${button({ tone: "bare" })} ${ui({ borderRadius: tokens.radius.sm, paddingInline: tokens.spacing[2], paddingBlock: tokens.spacing[1], textStyle: "caption-emphasized", transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast })}`,
        selected: ui({ backgroundColor: tokens.color.primary, color: tokens.color.on_primary }),
        notSelected: ui({ color: tokens.color.text_muted }),
      })}>{row.label}</button>
    </template>
  </div>
</div>
