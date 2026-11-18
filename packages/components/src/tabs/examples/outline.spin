<script lang="ts">
import { tabs } from "../tabs.presentation.ts";

const s = tabs({
 items: [
  { value: "tab1", label: "Inbox", content: "Deploy notifications and mentions." },
  { value: "tab2", label: "Drafts", content: "Unfinished incident notes." },
  { value: "tab3", label: "Sent", content: "Shipped changelogs and receipts." },
 ],
 defaultValue: "tab1",
});
</script>

<div {...s.Root({ base: "mx-auto flex w-full max-w-md flex-col items-center" })}>
 <div {...s.List({ base: "mb-4 flex w-fit overflow-hidden rounded-lg border" })}>
  <template for={s.items} as={row} key={row.value}>
   <button
    {...s.Trigger(row, {
     base: "bare px-4 py-2 type-label transition-colors",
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
