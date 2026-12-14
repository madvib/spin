<script lang="ts">
import { icon } from "minimal-ui/icons";
import { ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
import { button } from "minimal-ui/primitives";
import { toc } from "@spinjs/runtime/toc";

const s = toc({
  items: [],
  multiple: false,
});
</script>

<div {...s.Root({ base: ui({ width: "full" }) })}>
  <nav {...s.Nav({ base: ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2] }) })}>
    <span {...s.Title({ base: ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2], textStyle: "overline", textTransform: "uppercase", color: tokens.color.text_muted }) })}>
      <span class={`${icon("align-left", { size: "sm" })} ${ui({ flexShrink: 0 })}`} aria-hidden="true"></span>
      <span>On this page</span>
    </span>
    <ul {...s.List({ base: ui({ display: "flex", flexDirection: "column" }) })}>
      <template for={s.items} as={row} key={row.value}>
        <li {...s.Item(row)}>
          <a {...s.Link(row, {
            base: `${button({ tone: "bare" })} ${ui({ display: "block", borderInlineStartWidth: tokens.border.width_2, borderStyle: "solid", borderColor: tokens.color.border, paddingBlock: tokens.spacing[1], paddingInlineStart: tokens.spacing[3], textStyle: "caption", color: tokens.color.text_muted, transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, states: { hover: { borderColor: tokens.color.border_strong } } })}`,
            deep: ui({ paddingInlineStart: tokens.spacing[6] }),
            active: ui({ borderColor: tokens.color.primary, color: tokens.color.primary }),
          })}>{row.label}</a>
        </li>
      </template>
    </ul>
  </nav>
</div>

