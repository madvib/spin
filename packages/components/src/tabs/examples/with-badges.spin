<script lang="ts">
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

<div {...s.Root({ base: "mx-auto flex w-full max-w-md flex-col items-center" })}>
 <div {...s.List({ base: "mb-4 flex gap-2" })}>
  <template for={s.items} as={row} key={row.value}>
   <button
    {...s.Trigger(row, {
     base: "bare flex flex-col items-center gap-1 rounded-md px-4 py-3 type-label transition-all",
     selected: "bg-surface shadow-sm",
     notSelected: "text-muted",
    })}
   ><span class="bare grid h-6 w-6 place-items-center rounded-full type-caption-emphasized aria-[selected=true]:bg-selected aria-[selected=true]:text-on-selected aria-[selected=false]:bg-surface-sunken aria-[selected=false]:text-muted" aria-hidden="true">{row.badge}</span><span>{row.label}</span></button>
  </template>
 </div>
 <template for={s.items} as={row} key={row.value}>
  <p {...s.Content(row, { base: "text-center text-muted" })}>{row.content}</p>
 </template>
</div>
