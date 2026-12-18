<script lang="ts">
import { ui } from "@spinjs/spin";
import { tokens } from "@spinjs/theme/tokens";
import { tabs } from "@spinjs/spin/machines";

const tabList = tabs({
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

<div {...tabList.Root({ base: ui({ marginInline: "auto", display: "flex", width: "full", maxWidth: tokens.breakpoint.md, flexDirection: "column", alignItems: "center" }) })}>
 <div {...tabList.List({ base: ui({ marginBottom: tokens.spacing[4], display: "flex", gap: tokens.spacing[2], maxWidth: "full", overflowX: "auto" }) })}>
  <template for={tabList.items} as={row} key={row.value}>
   <button
    {...tabList.Trigger(row, {
     base: `${ui({ borderRadius: tokens.radius.full, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, paddingInline: tokens.spacing[4], paddingBlock: tokens.spacing[1], textStyle: "label", transitionProperty: "all" })}`,
     selected: ui({ borderColor: tokens.color.text, backgroundColor: tokens.color.text, color: tokens.color.surface }),
     notSelected: ui({ borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, color: tokens.color.text_muted }),
    })}
   >{row.label}</button>
  </template>
 </div>
 <template for={tabList.items} as={row} key={row.value}>
  <p {...tabList.Content(row, { base: ui({ textAlign: "center", color: tokens.color.text_muted }) })}>{row.content}</p>
 </template>
</div>
