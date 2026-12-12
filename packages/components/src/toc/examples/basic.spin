<script lang="ts">
import { rem, ui } from "@spinjs/components/styles";
import { tokens } from "spin/tokens";
import { toc } from "../toc.presentation.ts";

const machine = toc({
  items: [
    { value: "overview", label: "Overview", depth: 2 },
    { value: "installation", label: "Installation", depth: 2 },
    { value: "vite-plugin", label: "Vite plugin", depth: 3 },
    { value: "verification", label: "Verification", depth: 2 },
  ],
  defaultActiveIds: ["overview"],
});
</script>

<div {...machine.Root({ base: ui({ width: "full", maxWidth: rem(16) }) })}>
  <nav {...machine.Nav({ base: ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2] }) })}>
    <h2 {...machine.Title({ base: ui({ textStyle: "label", color: tokens.color.text_muted }) })}>
      On this page
    </h2>
    <ul {...machine.List({ base: ui({ listStyleType: "none", margin: 0, padding: 0 }) })}>
      <template for={machine.items} as={row} key={row.value}>
        <li {...machine.Item(row, { base: ui({ margin: 0 }) })}>
          <a {...machine.Link(row, {
            base: ui({ display: "block", textAlign: "start", textStyle: "body-sm", lineHeight: tokens.font.leading.snug, color: tokens.color.text_muted, textDecorationLine: "none", borderInlineStartWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, paddingBlock: tokens.spacing[1], paddingInlineStart: tokens.spacing[3], transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, states: { hover: { color: tokens.color.text } } }),
            deep: ui({ paddingInlineStart: tokens.spacing[5] }),
            active: ui({ borderInlineStartColor: tokens.color.primary, color: tokens.color.primary, fontWeight: tokens.font.weight.semibold }),
          })}>{row.label}</a>
        </li>
      </template>
    </ul>
  </nav>
</div>
