<script lang="ts">
import { tabs } from "../tabs.presentation.ts";

const s = tabs({
 items: [
  { value: "tab1", label: "Files", content: "The checkout-api release bundle." },
  { value: "tab2", label: "History", content: "Every deploy, rollback, and flag flip." },
  { value: "tab3", label: "Security", content: "API tokens, members, and audit log." },
 ],
 defaultValue: "tab1",
});
</script>

<div {...s.Root({ base: "mx-auto flex w-full max-w-md flex-col items-center" })}>
 <div {...s.List({ base: "mb-4 flex gap-1" })}>
  <template for={s.items} as={row} key={row.value}>
   <button
    {...s.Trigger(row, {
     base: "bare rounded-md px-4 py-2 type-label transition-colors hover:bg-surface",
     selected: "bg-surface",
     notSelected: "text-muted",
    })}
   >{row.label}</button>
  </template>
 </div>
 <template for={s.items} as={row} key={row.value}>
  <p {...s.Content(row, { base: "text-center text-muted" })}>{row.content}</p>
 </template>
</div>
