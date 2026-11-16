<script lang="ts">
import { cascade } from "../cascade.presentation.ts";

const machine = cascade({
  collection:
    '[{"value":"asia","label":"Asia","children":[{"value":"india","label":"India"},{"value":"japan","label":"Japan"}]},{"value":"europe","label":"Europe","children":[{"value":"france","label":"France"},{"value":"germany","label":"Germany"}]}]',
});
</script>
<div class="relative w-64 max-w-full" {...machine.getRootProps()}>
  <label
    class="block transition-opacity duration-fast ease-decelerate"
    {...machine.getLabelProps()}>Region</label>

  <div class="flex items-center gap-1" {...machine.getControlProps()}>
    <button
      class="bare flex h-8 min-w-0 flex-1 items-center gap-2 rounded-md border bg-field px-3 type-label transition-colors duration-fast ease-decelerate hover:border-strong"
      {...machine.getTriggerProps()}
    >
      <span class="min-w-0 flex-1 truncate text-left"
        {...machine.getValueTextProps()}>
        <span class="text-muted" hidden={machine.value.length > 0}>Select region…</span>
        <template for={machine.getValueTextRows()} as={row} key={row.value}>
          <span>{row.value}</span>
        </template>
      </span>
      <span
        aria-hidden="true"
        class="shrink-0 text-muted transition-transform duration-fast ease-decelerate"
        {...machine.getIndicatorProps()}
      ><span class="i-lucide-chevron-down icon-sm" aria-hidden="true"></span></span>
    </button>
    <button
      aria-hidden="true"
      tabindex="-1"
      hidden={machine.value.length === 0}
      class="ghost icon s-sm flex h-6 w-6 shrink-0 items-center justify-center text-muted hover:bg-surface"
      {...machine.getClearTriggerProps()}
    ><span class="i-lucide-x icon-sm" aria-hidden="true"></span></button>
  </div>

  <div
    class="absolute z-dropdown inset-x-0 top-full mt-1 origin-top-left transition duration-fast ease-decelerate"
    {...machine.getPositionerProps()}
  >
    <div
      class="panel flex w-max max-w-[calc(100vw-2rem)] gap-1 overflow-x-auto"
      {...machine.getContentProps()}
    >
      <template for={machine.getLevels()} as={level} key={level.key}>
        <div
          class="panel-list max-h-56 w-40 overflow-y-auto overscroll-contain"
          {...machine.getListProps(level)}
        >
          <template for={machine.getItems(level)} as={row} key={row.key}>
            <div
              class="bare flex cursor-default items-center gap-2 rounded-md px-2 py-1 type-body transition-colors duration-fast ease-decelerate"
              {...machine.getItemProps(row)}
            >
              <span class="min-w-0 flex-1 truncate"
                {...machine.getItemTextProps(row)}>{row.label}</span>
              <span
                aria-hidden="true"
                class="shrink-0 text-muted"
                hidden={!row.hasChildren}
              ><span class="i-lucide-chevron-right type-caption" aria-hidden="true"></span></span>
              <span
                aria-hidden="true"
                class="shrink-0 text-primary"
                {...machine.getItemIndicatorProps(row)}
              ><span class="i-lucide-check type-caption" aria-hidden="true"></span></span>
            </div>
          </template>
        </div>
      </template>
    </div>

  </div>

  <input {...machine.getHiddenInputProps()} />
</div>

<style>
[data-part="label"][data-disabled] {
  @apply opacity-50;
}

[data-part="trigger"][data-state="open"] {
  @apply border-strong bg-surface-raised;
}

[data-part="trigger"][data-focus] {
  @apply ring-2 ring-border-strong;
}

[data-part="trigger"][data-disabled] {
  @apply opacity-50 cursor-not-allowed;
}

[data-part="indicator"][data-state="open"] {
  @apply rotate-180;
}

[data-part="positioner"]:not([data-state="open"]) {
  @apply pointer-events-none invisible scale-95 opacity-0;
}
</style>
