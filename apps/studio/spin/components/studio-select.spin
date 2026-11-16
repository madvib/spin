<script lang="ts">
import { select } from "@spinjs/components/select";

const machine = select({});
</script>
<div class="relative min-w-0" {...machine.getRootProps()}>
  <div class="flex items-center gap-1" {...machine.getControlProps()}>
    <button
      class={["bare flex h-8 min-w-0 flex-1 items-center gap-2 rounded-md border bg-surface px-2 py-1 type-label transition-colors duration-fast ease-decelerate hover:bg-surface-raised", { "bg-surface-raised": machine.open, "ring-2 ring-border-strong": machine.focused }]}
      {...machine.getTriggerProps()}
    >
      <span class="min-w-0 flex-1 truncate text-left"
        {...machine.getValueTextProps()}>
        <span show={machine.getSelectedRows().length === 0} class="text-muted">Pick…</span>
        <template for={machine.getSelectedRows()} as={row} key={row.value}>
          <span>{row.label}</span>
        </template>
      </span>
      <span
        aria-hidden="true"
        class={["shrink-0 text-muted transition-transform duration-fast ease-decelerate", { "rotate-180": machine.open }]}
        {...machine.getTriggerIndicatorProps()}
      ><span class="inline-block icon-sm i-lucide-chevron-down" aria-hidden="true"></span></span>
    </button>
  </div>

  <div
    class={["absolute z-dropdown left-0 top-full mt-1 w-full origin-top-left transition duration-fast ease-decelerate min-w-[12rem]", { "pointer-events-none invisible scale-95 opacity-0": !machine.open }]}
    {...machine.getPositionerProps()}
  >
    <div
      class="panel max-h-56 overflow-y-auto overscroll-contain"
      {...machine.getContentProps()}
    >
      <div class="panel-list" role="group" {...machine.getListProps()}>
        <template for={machine.getRows()} as={row} key={row.value}>
          <div
            class="flex cursor-default items-center gap-2 rounded-md px-2 py-1 type-body transition-colors duration-fast ease-decelerate"
            {...machine.getItemProps(row)}
          >
            <span class="min-w-0 flex-1 truncate"
              {...machine.getItemTextProps(row)}>{row.label}</span>
            <span
              aria-hidden="true"
              class={["shrink-0 text-primary opacity-0 transition-opacity duration-fast ease-decelerate", { "opacity-100": machine.getItemState(row).selected }]}
              {...machine.getItemIndicatorProps(row)}
            ><span class="i-lucide-check type-caption" aria-hidden="true"></span></span>
          </div>
        </template>
      </div>
    </div>
  </div>

  <select class="sr-only" {...machine.getHiddenSelectProps()}
    aria-hidden="true"></select>
</div>
