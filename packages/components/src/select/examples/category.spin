<script lang="ts">
import { select } from "../select.presentation.ts";

const machine = select({
  items: [
    { "value": "react", "label": "React" },
    { "value": "vue", "label": "Vue" },
    { "value": "angular", "label": "Angular" },
    { "value": "svelte", "label": "Svelte" },
    { "value": "ui-design", "label": "UI Design" },
    { "value": "ux-design", "label": "UX Design" },
    { "value": "graphic-design", "label": "Graphic Design" },
    { "value": "product-management", "label": "Product Management" },
    { "value": "marketing", "label": "Marketing" },
    { "value": "sales", "label": "Sales" },
  ],
});
</script>
<div class="relative w-64 max-w-full" {...machine.getRootProps()}>
  <label
    class="block transition-opacity duration-fast ease-decelerate"
    {...machine.getLabelProps()}>Category</label>

  <div class="flex items-center gap-1" {...machine.getControlProps()}>
    <button
      class="bare"
      {...machine.getTriggerProps()}>
      <span class="min-w-0 flex-1 truncate text-left"
        {...machine.getValueTextProps()}>
        <template for={machine.getSelectedRows()} as={row} key={row.value}>
          <span>{row.label}</span>
        </template>
      </span>
      <span aria-hidden="true"
        {...machine.getTriggerIndicatorProps()}><span class="i-lucide-chevron-down type-caption" aria-hidden="true"></span></span>
    </button>
    <button aria-hidden="true" tabindex="-1"
      class="flex h-6 w-6 shrink-0 items-center justify-center ghost icon s-sm text-muted transition-colors duration-fast ease-decelerate hover:bg-surface"
      {...machine.getClearTriggerProps()}><span class="i-lucide-x type-caption" aria-hidden="true"></span></button>
  </div>

  <div
    class="absolute z-dropdown left-0 top-full mt-1 w-full origin-top-left transition duration-fast ease-decelerate min-w-[12rem]"
    {...machine.getPositionerProps()}>
    <div
      class="max-h-56 overflow-y-auto overscroll-contain rounded-lg border bg-surface-raised p-1 shadow-lg"
      {...machine.getContentProps()}>
      <div role="group" class="flex flex-col p-1" {...machine.getListProps()}>
        <template for={machine.getRows()} as={row} key={row.value}>
          <div
            {...machine.getItemProps(row)}>
            <span class="min-w-0 flex-1 truncate"
              {...machine.getItemTextProps(row)}>{row.label}</span>
            <span aria-hidden="true"
              {...machine.getItemIndicatorProps(row)}><span class="i-lucide-check type-caption" aria-hidden="true"></span></span>
          </div>
        </template>
      </div>
    </div>
  </div>

  <select class="sr-only" {...machine.getHiddenSelectProps()}
    aria-hidden="true"></select>
</div>

<style>
[data-part="label"][data-disabled] {
  @apply opacity-50;
}

[data-part="trigger"] {
  @apply flex h-8 min-w-0 flex-1 items-center gap-2 rounded-md border bg-surface px-3 type-label transition-colors duration-fast ease-decelerate hover:bg-surface-raised;
}

[data-part="trigger"][data-state="open"] {
  @apply bg-surface-raised border-strong;
}

[data-part="trigger"][data-focused] {
  @apply ring-2 ring-border-strong;
}

[data-part="trigger"][data-disabled] {
  @apply opacity-50 cursor-not-allowed;
}

[data-part="triggerIndicator"] {
  @apply shrink-0 text-muted transition-transform duration-fast ease-decelerate;
}

[data-part="triggerIndicator"][data-state="open"] {
  @apply rotate-180;
}

[data-part="positioner"][data-state="closed"] {
  @apply pointer-events-none invisible scale-95 opacity-0;
}

[data-part="item"] {
  @apply flex cursor-default items-center gap-2 rounded-md px-2 py-1 type-body transition-colors duration-fast ease-decelerate;
}

[data-part="item"][data-highlighted] {
  @apply bg-surface;
}

[data-part="item"][data-disabled] {
  @apply opacity-50 pointer-events-none;
}

[data-part="itemIndicator"] {
  @apply shrink-0 text-primary opacity-0 transition-opacity duration-fast ease-decelerate;
}

[data-part="itemIndicator"][data-selected] {
  @apply opacity-100;
}
</style>
