<script lang="ts">
import { button } from "@spinjs/components/primitives";
import { ui } from "@spinjs/components/styles";
import { tokens } from "spin/tokens";
import { tabs } from "../tabs.presentation.ts";

const s = tabs({
 items: [
  {
   value: "tasks",
   label: "Tasks",
   content: "Eight open, two blocking Deploy #4821.",
   badge: "8",
  },
  {
   value: "messages",
   label: "Messages",
   content: "Tomas asked about the canary graph.",
   badge: "5",
  },
  {
   value: "alerts",
   label: "Alerts",
   content: "Two firing, both on checkout-api.",
   badge: "2",
  },
 ],
 defaultValue: "tasks",
});
</script>

<div {...s.Root({ base: ui({ marginInline: "auto", display: "flex", width: "full", maxWidth: tokens.breakpoint.md, flexDirection: "column", alignItems: "center" }) })}>
 <div {...s.List({ base: ui({ marginBottom: tokens.spacing[4], display: "flex", gap: tokens.spacing[2] }) })}>
  <template for={s.items} as={row} key={row.value}>
   <button
    {...s.Trigger(row, {
     base: `${button({ tone: "bare" })} ${ui({ display: "flex", flexDirection: "column", alignItems: "center", gap: tokens.spacing[1], borderRadius: tokens.radius.md, paddingInline: tokens.spacing[4], paddingBlock: tokens.spacing[3], textStyle: "label", transitionProperty: "all" })}`,
     selected: ui({ backgroundColor: tokens.color.surface, boxShadow: tokens.shadow.sm }),
     notSelected: ui({ color: tokens.color.text_muted }),
    })}
   ><span class={`${button({ tone: "bare" })} ${ui({ display: "grid", height: tokens.spacing[6], width: tokens.spacing[6], placeItems: "center", borderRadius: tokens.radius.full, textStyle: "caption-emphasized" })}`} aria-hidden="true">{row.badge}</span><span>{row.label}</span></button>
  </template>
 </div>
 <template for={s.items} as={row} key={row.value}>
  <p {...s.Content(row, { base: ui({ textAlign: "center", color: tokens.color.text_muted }) })}>{row.content}</p>
 </template>
</div>
