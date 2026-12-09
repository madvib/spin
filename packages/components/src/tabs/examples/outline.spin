<script lang="ts">
import { button } from "@spinjs/components/primitives";
import { ui } from "@spinjs/components/styles";
import { tokens } from "spin/tokens";
import { tabs } from "../tabs.presentation.ts";

const s = tabs({
 items: [
  { value: "tab1", label: "Inbox", content: "Deploy notifications and mentions." },
  { value: "tab2", label: "Drafts", content: "Unfinished incident notes." },
  { value: "tab3", label: "Sent", content: "Shipped changelogs and receipts." },
 ],
 defaultValue: "tab1",
});
</script>

<div {...s.Root({ base: ui({ marginInline: "auto", display: "flex", width: "full", maxWidth: tokens.breakpoint.md, flexDirection: "column", alignItems: "center" }) })}>
 <div {...s.List({ base: ui({ marginBottom: tokens.spacing[4], display: "flex", width: "fit", overflow: "hidden", borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border }) })}>
  <template for={s.items} as={row} key={row.value}>
   <button
    {...s.Trigger(row, {
     base: `${button({ tone: "bare" })} ${ui({ paddingInline: tokens.spacing[4], paddingBlock: tokens.spacing[2], textStyle: "label", transitionProperty: "colors" })}`,
     selected: ui({ backgroundColor: tokens.color.surface }),
     notSelected: ui({ color: tokens.color.text_muted }),
    })}
   >{row.label}</button>
  </template>
 </div>
 <template for={s.items} as={row} key={row.value}>
  <p {...s.Content(row, { base: ui({ textAlign: "center", color: tokens.color.text_muted }) })}>{row.content}</p>
 </template>
</div>
