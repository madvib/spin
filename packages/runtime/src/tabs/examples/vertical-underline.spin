<script lang="ts">
import { ui } from "@spinjs/spin";
import { tokens } from "@spinjs/theme/tokens";
import { tabs } from "@spinjs/spin/machines";

const tabList = tabs({
  items: [
    {
      value: "account",
      label: "Account",
      content: "Priya Raman, workspace owner.",
    },
    {
      value: "tokens",
      label: "API Tokens",
      content: "checkout-api ships with two live tokens.",
    },
    {
      value: "sessions",
      label: "Sessions",
      content: "Three sessions, one from Berlin.",
    },
  ],
  defaultValue: "account",
  orientation: "vertical",
});
</script>

<div {...tabList.Root({ base: ui({ marginInline: "auto", display: "flex", width: "full", maxWidth: tokens.breakpoint.md, alignItems: "start", gap: tokens.spacing[4] }) })}>
 <div {...tabList.List({ base: ui({ display: "flex", maxWidth: "full", overflowX: "auto", flexShrink: 0, flexDirection: "column", borderLeftWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border }) })}>
  <template for={tabList.items} as={row} key={row.value}>
   <button
    {...tabList.Trigger(row, {
     base: `${ui({ borderLeftWidth: tokens.border.width_2, borderStyle: "solid", borderColor: tokens.color.border, paddingInline: tokens.spacing[4], paddingBlock: tokens.spacing[2], textAlign: "left", textStyle: "label", transitionProperty: "colors" })}`,
     selected: ui({ borderColor: tokens.color.primary }),
     notSelected: ui({ borderColor: "transparent", color: tokens.color.text_muted }),
    })}
   >{row.label}</button>
  </template>
 </div>
 <div class={ui({ flex: 1, borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface, padding: tokens.spacing[4] })}>
  <template for={tabList.items} as={row} key={row.value}>
   <p {...tabList.Content(row, { base: ui({ color: tokens.color.text_muted }) })}>{row.content}</p>
  </template>
 </div>
</div>
