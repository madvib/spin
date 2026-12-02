<script lang="ts">
import { tabs } from "../tabs.presentation.ts";

const s = tabs({
 items: [
  {
   value: "tab1",
   label: "Charts",
   content: "Latency and error budgets for Deploy #4821.",
  },
  { value: "tab2", label: "Team", content: "Priya, Tomas, and the on-call rotation." },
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
 <div {...s.List({ base: "mb-4 flex w-fit gap-1 rounded-lg bg-surface-raised p-1" })}>
  <template for={s.items} as={row} key={row.value}>
   <button
    {...s.Trigger(row, {
     base: "bare grid h-10 w-10 place-items-center rounded-md transition-all",
     selected: "bg-surface shadow-sm",
     notSelected: "text-muted",
    })}
   ><span class="i-lucide-chart-bar type-code" aria-hidden="true" show={row.value === "tab1"}></span><span class="i-lucide-users type-code" aria-hidden="true" show={row.value === "tab2"}></span><span class="i-lucide-settings type-code" aria-hidden="true" show={row.value === "tab3"}></span><span class="sr-only">{row.label}</span></button>
  </template>
 </div>
 <template for={s.items} as={row} key={row.value}>
  <p {...s.Content(row, { base: "text-center text-muted" })}>{row.content}</p>
 </template>
</div>
