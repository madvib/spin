<script lang="ts">
  import { combobox } from "../combobox.presentation.ts";

  const machine = combobox({
    placeholder: "Search directory...",
    items: [
      { value: "ada", label: "Ada Lovelace — Analytical Engine" },
      { value: "grace", label: "Grace Hopper — Compiler Systems" },
      { value: "margaret", label: "Margaret Hamilton — Flight Software" },
      { value: "barbara", label: "Barbara Liskov — Distributed Systems" },
      { value: "radia", label: "Radia Perlman — Network Routing" },
    ],
  });
</script>

<div class="relative w-64 max-w-full" {...machine.getRootProps()}>
  <label
    class="block transition-colors duration-fast ease-decelerate"
    {...machine.getLabelProps()}
  >Assignee</label>

  <div class="relative" {...machine.getControlProps()}>
    <input
      class="w-full transition-colors duration-fast ease-decelerate placeholder:text-muted"
      placeholder="Search directory..."
      {...machine.getInputProps()}
    />

    <div class="absolute inset-y-0 right-0 flex items-center gap-1 pr-1">
      <button
        class="ghost icon s-sm"
        {...machine.getClearTriggerProps()}
      ><span aria-hidden="true"><span class="inline-block icon-sm i-lucide-x" aria-hidden="true"></span></span></button>
      <button
        class="ghost icon s-sm"
        {...machine.getTriggerProps()}
      ><span aria-hidden="true" class="transition-transform duration-fast ease-decelerate" {...machine.getTriggerIndicatorProps()}><span class="inline-block icon-sm i-lucide-chevron-down" aria-hidden="true"></span></span></button>
    </div>

    <div
      class="absolute left-0 top-full z-dropdown mt-1 w-full origin-top transition duration-fast ease-decelerate"
      {...machine.getPositionerProps()}
    >
      <div
        class="overflow-hidden rounded-lg border bg-surface-raised shadow-lg"
        {...machine.getContentProps()}
      >
        <div class="max-h-[15rem] overflow-y-auto p-1 transition-opacity duration-fast ease-decelerate" {...machine.getListProps()}>
          <template for={machine.getBlocks()} as={block} key={block.id}>
            <div class="py-1" {...machine.getItemGroupProps(block)}>
              <span class="block px-2 py-1 type-caption-emphasized text-muted" {...machine.getItemGroupLabelProps(block)}>{block.label}</span>
              <template for={machine.getRows(block)} as={row} key={row.value}>
                <div
                  class="relative flex cursor-default select-none items-center gap-2 rounded-md px-2 py-1 type-body transition-colors duration-fast ease-decelerate"
                  {...machine.getItemProps(row)}
                >
                  <span class="min-w-0 flex-1 truncate" {...machine.getItemTextProps(row)}>{row.label}</span>
                  <span
                    aria-hidden="true"
                    class="shrink-0 text-primary scale-50 opacity-0 transition-all duration-fast ease-decelerate"
                    {...machine.getItemIndicatorProps(row)}
                  ><span class="inline-block icon-sm i-lucide-check" aria-hidden="true"></span></span>
                </div>
              </template>
            </div>
          </template>
        </div>
      </div>
    </div>
  </div>
</div>

<style>
[data-part="label"][data-disabled] {
  @apply opacity-50 cursor-not-allowed;
}

[data-part="label"][data-focus] {
  @apply text-primary;
}

[data-part="input"][data-disabled] {
  @apply opacity-60 cursor-not-allowed;
}

[data-part="input"][data-invalid] {
  @apply border-strong;
}

[data-part="input"][data-state="open"] {
  @apply border-primary;
}

[data-part="trigger"][data-disabled] {
  @apply cursor-not-allowed;
}

[data-part="triggerIndicator"][data-state="open"] {
  @apply rotate-180;
}

[data-part="positioner"]:not([data-state="open"]) {
  @apply pointer-events-none invisible scale-95 opacity-0;
}

[data-part="content"][data-disabled] {
  @apply opacity-60;
}

[data-part="list"][data-empty] {
  @apply hidden;
}

[data-part="item"][data-highlighted] {
  @apply bg-surface;
}

[data-part="item"][data-selected] {
  @apply text-primary;
}

[data-part="item"][data-disabled] {
  @apply cursor-not-allowed opacity-50;
}

[data-part="itemIndicator"][data-selected] {
  @apply scale-100 opacity-100;
}
</style>
