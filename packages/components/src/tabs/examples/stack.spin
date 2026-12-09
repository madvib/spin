<script lang="ts">
import { button } from "@spinjs/components/primitives";
import { ui } from "@spinjs/components/styles";
import { tokens } from "spin/tokens";
import { tabs } from "../tabs.presentation.ts";

const s = tabs({
 items: [
  { value: "tab1", label: "Profile", content: "Priya Raman, on-call this week." },
  { value: "tab2", label: "Billing", content: "Seats, usage, and invoices." },
  { value: "tab3", label: "Privacy", content: "Audit log retention and SSO." },
 ],
 defaultValue: "tab1",
});
</script>

<div {...s.Root({ base: ui({ marginInline: "auto", display: "flex", width: "full", maxWidth: tokens.breakpoint.md, flexDirection: "column", alignItems: "center" }) })}>
 <div {...s.List({ base: ui({ marginBottom: tokens.spacing[3], display: "flex", width: "full", justifyContent: "center", gap: tokens.spacing[1], borderBottomWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, paddingInline: tokens.spacing[2] }) })}>
  <template for={s.items} as={row} key={row.value}>
   <button
    {...s.Trigger(row, {
     base: `${button({ tone: "bare" })} ${ui({ borderStartStartRadius: tokens.radius.md, borderStartEndRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, borderBottomWidth: 0, borderStyle: "solid", borderColor: tokens.color.border, borderStyle: "solid", paddingInline: tokens.spacing[6], paddingBlock: tokens.spacing[2], textStyle: "label", transitionProperty: "colors" })}`,
     selected: ui({ borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface }),
     notSelected: ui({ borderColor: "transparent", color: tokens.color.text_muted }),
    })}
   >{row.label}</button>
  </template>
 </div>
 <template for={s.items} as={row} key={row.value}>
  <p {...s.Content(row, { base: ui({ textAlign: "center", color: tokens.color.text_muted }) })}>{row.content}</p>
 </template>
</div>
