<script lang="ts">

import { ui } from "@spinjs/components/styles";
import { tokens } from "spin/tokens";
import { tabs } from "../tabs.presentation.ts";

const s = tabs({
 items: [
  {
   value: "tab1",
   label: "Overview",
   content: "Fleet health at a glance.",
  },
  {
   value: "tab2",
   label: "Deployments",
   content: "Deploy #4821 is live on checkout-api.",
  },
  {
   value: "tab3",
   label: "Settings",
   content: "Workspace preferences and API tokens.",
  },
 ],
 defaultValue: "tab1",
});
</script>

<div {...s.Root({ base: ui({ marginInline: "auto", display: "flex", width: "full", maxWidth: tokens.breakpoint.md, flexDirection: "column", alignItems: "center" }) })}>
 <div {...s.List({ base: ui({ marginBottom: tokens.spacing[4], display: "flex", gap: tokens.spacing[2], maxWidth: "full", overflowX: "auto" }) })}>
  <template for={s.items} as={row} key={row.value}>
   <button
    {...s.Trigger(row, {
     base: `${ui({ borderRadius: tokens.radius.full, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, paddingInline: tokens.spacing[4], paddingBlock: tokens.spacing[1], textStyle: "label", transitionProperty: "all" })}`,
     selected: ui({ borderColor: tokens.color.text, backgroundColor: tokens.color.text, color: tokens.color.surface }),
     notSelected: ui({ borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, color: tokens.color.text_muted }),
    })}
   >{row.label}</button>
  </template>
 </div>
 <template for={s.items} as={row} key={row.value}>
  <p {...s.Content(row, { base: ui({ textAlign: "center", color: tokens.color.text_muted }) })}>{row.content}</p>
 </template>
</div>
