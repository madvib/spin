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
});
</script>

<div {...s.Root({ base: "mx-auto flex w-full max-w-md flex-col items-center" })}>
 <div {...s.List({ base: "mb-4 flex gap-2" })}>
  <template for={s.items} as={row} key={row.value}>
   <button
    {...s.Trigger(row, {
     base: "bare rounded-full border px-4 py-1 type-label transition-all",
     selected: "border-selected bg-selected text-on-selected",
     notSelected: "border text-muted",
    })}
   >{row.label}</button>
  </template>
 </div>
 <template for={s.items} as={row} key={row.value}>
  <p {...s.Content(row, { base: "text-center text-muted" })}>{row.content}</p>
 </template>
</div>
