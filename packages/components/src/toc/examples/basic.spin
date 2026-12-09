<script lang="ts">
import { button } from "@spinjs/components/primitives";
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

<div {...machine.Root({ base: ui({ marginInline: "auto", width: "full", maxWidth: rem(16) }) })}>
  <nav {...machine.Nav({ base: ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2] }) })}>
    <h2 {...machine.Title({ base: ui({ textTransform: "uppercase", color: tokens.color.text_muted }) })}>
      On this page
    </h2>
    <ul {...machine.List({ base: ui({ listStyleType: "none", borderInlineStartWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border }) })}>
      <template for={machine.items} as={row} key={row.value}>
        <li {...machine.Item(row)}>
          <a {...machine.Link(row, {
            base: `${button({ tone: "bare" })} ${ui({ display: "block", borderInlineStartWidth: tokens.border.width_2, borderStyle: "solid", borderColor: tokens.color.border, paddingBlock: tokens.spacing[1], paddingInlineStart: tokens.spacing[3], transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast })}`,
            deep: ui({ paddingInlineStart: tokens.spacing[6] }),
            active: ui({ borderColor: tokens.color.primary, color: tokens.color.primary }),
          })}>{row.label}</a>
        </li>
      </template>
    </ul>
  </nav>
</div>
