<script lang="ts">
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
 orientation: "vertical",
});
</script>

<div {...s.Root({ base: "mx-auto flex w-full max-w-md items-start gap-4" })}>
 <div {...s.List({ base: "flex shrink-0 flex-col gap-1 rounded-lg bg-surface-raised p-1" })}>
  <template for={s.items} as={row} key={row.value}>
   <button
    {...s.Trigger(row, {
     base: "bare rounded-md px-4 py-2 text-left type-label transition-all",
     selected: "bg-surface shadow-sm",
     notSelected: "text-muted",
    })}
   >{row.label}</button>
  </template>
 </div>
 <template for={s.items} as={row} key={row.value}>
  <p {...s.Content(row, { base: "flex-1 pt-2 text-left text-muted" })}>{row.content}</p>
 </template>
</div>
