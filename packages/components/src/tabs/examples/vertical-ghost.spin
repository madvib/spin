<script lang="ts">
import { button } from "@spinjs/components/primitives";
import { ui } from "@spinjs/components/styles";
import { tokens } from "spin/tokens";
import { tabs } from "../tabs.presentation.ts";

const s = tabs({
 items: [
  {
   value: "general",
   label: "General",
   content: "Workspace name, region, and plan.",
  },
  {
   value: "members",
   label: "Members",
   content: "Priya, Tomas, and the on-call rotation.",
  },
  {
   value: "security",
   label: "Security",
   content: "Two-factor auth and the audit log.",
  },
 ],
 defaultValue: "general",
 orientation: "vertical",
});
</script>

<div {...s.Root({ base: ui({ marginInline: "auto", display: "flex", width: "full", maxWidth: tokens.breakpoint.md, alignItems: "start", gap: tokens.spacing[4] }) })}>
 <div {...s.List({ base: ui({ display: "flex", flexShrink: 0, flexDirection: "column", gap: tokens.spacing[1] }) })}>
  <template for={s.items} as={row} key={row.value}>
   <button
    {...s.Trigger(row, {
     base: `${button({ tone: "bare" })} ${ui({ borderRadius: tokens.radius.md, paddingInline: tokens.spacing[4], paddingBlock: tokens.spacing[2], textAlign: "left", textStyle: "label", transitionProperty: "colors", states: { hover: { backgroundColor: tokens.color.surface_raised } } })}`,
     selected: ui({ backgroundColor: tokens.color.surface_raised }),
     notSelected: ui({ color: tokens.color.text_muted }),
    })}
   >{row.label}</button>
  </template>
 </div>
 <div class={ui({ flex: 1, borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface, padding: tokens.spacing[4] })}>
  <template for={s.items} as={row} key={row.value}>
   <p {...s.Content(row, { base: ui({ color: tokens.color.text_muted }) })}>{row.content}</p>
  </template>
 </div>
</div>
