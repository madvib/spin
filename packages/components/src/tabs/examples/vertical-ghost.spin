<script lang="ts">
import { tabs } from "../tabs.presentation.ts";

const s = tabs({
 items: [
  {
   value: "general",
   label: "General",
   content: "Workspace name, region, and plan.",
  },
  {
   value: "members",
   label: "Members",
   content: "Priya, Tomas, and the on-call rotation.",
  },
  {
   value: "security",
   label: "Security",
   content: "Two-factor auth and the audit log.",
  },
 ],
 defaultValue: "general",
 orientation: "vertical",
});
</script>

<div {...s.Root({ base: "mx-auto flex w-full max-w-md items-start gap-4" })}>
 <div {...s.List({ base: "flex shrink-0 flex-col gap-1" })}>
  <template for={s.items} as={row} key={row.value}>
   <button
    {...s.Trigger(row, {
     base: "bare rounded-md px-4 py-2 text-left type-label transition-colors hover:bg-surface-raised",
     selected: "bg-surface-raised",
     notSelected: "text-muted",
    })}
   >{row.label}</button>
  </template>
 </div>
 <div class="flex-1 rounded-lg border bg-surface p-4">
  <template for={s.items} as={row} key={row.value}>
   <p {...s.Content(row, { base: "text-muted" })}>{row.content}</p>
  </template>
 </div>
</div>
