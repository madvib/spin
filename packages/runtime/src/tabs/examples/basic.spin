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
 <div {...tabList.List({ base: ui({ marginBottom: tokens.spacing[4], display: "flex", gap: tokens.spacing[1], maxWidth: "full", overflowX: "auto", borderRadius: tokens.radius.lg, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[1] }) })}>
  <template for={tabList.items} as={row} key={row.value}>
   <button
    {...tabList.Trigger(row, {
     base: `${ui({ borderRadius: tokens.radius.md, paddingInline: tokens.spacing[4], paddingBlock: tokens.spacing[2], textStyle: "label", transitionProperty: "all" })}`,
     selected: ui({ backgroundColor: tokens.color.surface, boxShadow: tokens.shadow.sm }),
     notSelected: ui({ color: tokens.color.text_muted }),
    })}
   >{row.label}</button>
  </template>
 </div>
 <template for={tabList.items} as={row} key={row.value}>
  <p {...tabList.Content(row, { base: ui({ textAlign: "center", color: tokens.color.text_muted }) })}>{row.content}</p>
 </template>
</div>
