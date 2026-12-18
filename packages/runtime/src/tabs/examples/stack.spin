<script lang="ts">
import { ui } from "@spinjs/spin";
import { tokens } from "@spinjs/theme/tokens";
import { tabs } from "@spinjs/spin/machines";

const tabList = tabs({
  items: [
    { value: "tab1", label: "Profile", content: "Priya Raman, on-call this week." },
    { value: "tab2", label: "Billing", content: "Seats, usage, and invoices." },
    { value: "tab3", label: "Privacy", content: "Audit log retention and SSO." },
  ],
  defaultValue: "tab1",
});
</script>

<div {...tabList.Root({ base: ui({ marginInline: "auto", display: "flex", width: "full", maxWidth: tokens.breakpoint.md, flexDirection: "column", alignItems: "center" }) })}>
 <div {...tabList.List({ base: ui({ marginBottom: tokens.spacing[3], display: "flex", maxWidth: "full", overflowX: "auto", width: "full", justifyContent: "center", gap: tokens.spacing[1], borderBottomWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, paddingInline: tokens.spacing[2] }) })}>
  <template for={tabList.items} as={row} key={row.value}>
   <button
    {...tabList.Trigger(row, {
     base: `${ui({ borderStartStartRadius: tokens.radius.md, borderStartEndRadius: tokens.radius.md, borderWidth: tokens.border.width, borderBottomWidth: 0, borderStyle: "solid", borderColor: tokens.color.border, paddingInline: tokens.spacing[6], paddingBlock: tokens.spacing[2], textStyle: "label", transitionProperty: "colors" })}`,
     selected: ui({ borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface }),
     notSelected: ui({ borderColor: "transparent", color: tokens.color.text_muted }),
    })}
   >{row.label}</button>
  </template>
 </div>
 <template for={tabList.items} as={row} key={row.value}>
  <p {...tabList.Content(row, { base: ui({ textAlign: "center", color: tokens.color.text_muted }) })}>{row.content}</p>
 </template>
</div>
