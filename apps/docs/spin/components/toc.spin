<script lang="ts">
import { icon } from "minimal-ui/icons";
import { ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "minimal-ui/tokens";
import { toc } from "@spinjs/spin/machines";

const contents = toc({
  items: [],
  multiple: false,
});
</script>

<div {...contents.Root({ base: ui({ width: "full" }) })}>
  <nav {...contents.Nav({ base: ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2] }) })}>
    <span {...contents.Title({ base: ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2], textStyle: "overline", textTransform: "uppercase", color: tokens.color.text_muted }) })}>
      <span class={`${icon("align-left", { size: "sm" })} ${ui({ flexShrink: 0 })}`} aria-hidden="true"></span>
      <span>On this page</span>
    </span>
    <ul {...contents.List({ base: ui({ display: "flex", flexDirection: "column" }) })}>
      <template for={contents.items} as={row} key={row.value}>
        <li {...contents.Item(row)}>
          <a {...contents.Link(row, {
            base: ui({
              display: "block",
              borderInlineStartWidth: tokens.border.width_2,
              borderStyle: "solid",
              borderColor: tokens.color.neutral[300],
              paddingBlock: tokens.spacing[1],
              paddingInlineStart: tokens.spacing[3],
              textStyle: "caption",
              textAlign: "start",
              textDecorationLine: "none",
              color: tokens.color.text_muted,
              transitionProperty: "colors",
              transitionDuration: tokens.motion.duration.fast,
              states: { hover: { borderColor: tokens.color.text_muted, color: tokens.color.text } },
            }),
            deep: ui({ paddingInlineStart: tokens.spacing[6] }),
            active: ui({ borderColor: tokens.color.primary, color: tokens.color.primary }),
          })}>{row.label}</a>
        </li>
      </template>
    </ul>
  </nav>
</div>

