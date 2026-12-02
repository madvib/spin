<script lang="ts">
import { tabs } from "@spinjs/components/tabs";

const s = tabs({
  items: [
    { value: "preview", label: "Preview" },
    { value: "code", label: "Code" },
  ],
  defaultValue: "preview",
});
</script>

<div {...s.Root({ base: "inline-flex shrink-0" })}>
  <div {...s.List({ base: "inline-flex items-center gap-1 rounded-md border bg-surface p-1" })}>
    <template for={s.items} as={row} key={row.value}>
      <button {...s.Trigger(row, {
        base: "bare rounded-sm px-2 py-1 type-caption-emphasized transition-colors duration-fast",
        selected: "bg-primary text-on-primary",
        notSelected: "text-muted",
      })}>{row.label}</button>
    </template>
  </div>
</div>
