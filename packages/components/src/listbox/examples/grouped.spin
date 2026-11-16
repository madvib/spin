<script lang="ts">
import { listbox } from "../listbox.presentation.ts";

const machine = listbox({
  items: [
    { "value": "react", "label": "React", "group": "Frontend Frameworks" },
    { "value": "vue", "label": "Vue", "group": "Frontend Frameworks" },
    { "value": "angular", "label": "Angular", "group": "Frontend Frameworks" },
    { "value": "svelte", "label": "Svelte", "group": "Frontend Frameworks" },
    { "value": "nodejs", "label": "Node.js", "group": "Backend" },
    { "value": "express", "label": "Express", "group": "Backend" },
    { "value": "fastapi", "label": "FastAPI", "group": "Backend" },
    { "value": "django", "label": "Django", "group": "Backend" },
    { "value": "postgresql", "label": "PostgreSQL", "group": "Databases" },
    { "value": "mongodb", "label": "MongoDB", "group": "Databases" },
    { "value": "redis", "label": "Redis", "group": "Databases" },
    { "value": "mysql", "label": "MySQL", "group": "Databases" },
  ],
});
</script>

<div class="w-64 max-w-full" {...machine.getRootProps()}>
  <label
    class="block transition-colors duration-fast ease-decelerate"
    {...machine.getLabelProps()}
  >Technologies</label>

  <span
    class="block type-body text-muted transition-colors duration-fast ease-decelerate"
    {...machine.getValueTextProps()}
  >{machine.valueAsString}</span>

  <div
    class="panel max-h-60 overflow-y-auto"
    {...machine.getContentProps()}
  >
    <template for={machine.getBlocks()} as={block} key={block.id}>
      <div class="py-1" {...machine.getItemGroupProps(block)}>
        <span class="block px-2 py-1 type-caption-emphasized text-muted"
          {...machine.getItemGroupLabelProps(block)}>{block.label}</span>
        <template for={machine.getRows(block)} as={row} key={row.value}>
          <div
            class="relative flex cursor-default select-none items-center gap-2 rounded-md px-2 py-1 type-body transition-colors duration-fast ease-decelerate"
            {...machine.getItemProps(row)}
          >
            <span class="min-w-0 flex-1 truncate"
              {...machine.getItemTextProps(row)}>{row.label}</span>
            <span
              aria-hidden="true"
              class="shrink-0 type-caption text-primary"
              {...machine.getItemIndicatorProps(row)}
            ><span class="i-lucide-check type-caption" aria-hidden="true"></span></span>
          </div>
        </template>
      </div>
    </template>
  </div>
</div>

<style>
[data-part="label"][data-disabled] {
  @apply opacity-50 cursor-not-allowed;
}

[data-part="value-text"][data-empty] {
  @apply hidden;
}

[data-part="item"][data-highlighted] {
  @apply bg-surface;
}

[data-part="item"][aria-selected="true"] {
  @apply bg-selected text-on-selected;
}

[data-part="item"][aria-disabled="true"] {
  @apply cursor-not-allowed opacity-50;
}
</style>
