<script lang="ts">
import { numberInput } from "../number-input.presentation.ts";

const machine = numberInput({ defaultValue: "42", step: "1" });
</script>

<div class="w-64 max-w-full" {...machine.getRootProps()}>
  <div class="mb-1 flex items-center justify-between gap-2">
    <label
      class="transition-opacity duration-fast ease-decelerate"
      {...machine.getLabelProps()}>Interactive Value</label>
    <span
      class="type-caption text-muted tabular-nums transition-colors duration-fast"
      {...machine.getValueTextProps()}>{machine.value}</span>
  </div>

  <div class="flex items-center gap-2" {...machine.getControlProps()}>
    <button
      class="secondary icon s-sm"
      {...machine.getDecrementTriggerProps()}
    ><span aria-hidden="true"><span class="i-lucide-minus type-caption" aria-hidden="true"></span></span></button>
    <input
      class="w-[5rem] tabular-nums"
      {...machine.getInputProps()}
    />
    <button
      class="secondary icon s-sm"
      {...machine.getIncrementTriggerProps()}
    ><span aria-hidden="true"><span class="i-lucide-plus type-caption" aria-hidden="true"></span></span></button>
  </div>

  <div
    class="relative mt-2 h-[1.25rem] select-none touch-none rounded-md border bg-surface-raised transition-colors duration-fast ease-decelerate"
    {...machine.getScrubberProps()}
  >
    <span
      class="pointer-events-none absolute inset-0 flex items-center justify-center gap-1 type-caption text-muted transition-opacity duration-fast ease-decelerate"
      aria-hidden="true"><span class="i-lucide-chevron-left type-caption" aria-hidden="true"></span><span class="i-lucide-chevron-right type-caption" aria-hidden="true"></span></span>
    <span
      class="pointer-events-none fixed z-50 h-5 w-5 rounded-md border bg-surface-raised text-center type-caption shadow-lg transition-opacity duration-fast ease-decelerate"
      {...machine.getCursorProps()}
    ><span aria-hidden="true"><span class="i-lucide-move-horizontal type-caption" aria-hidden="true"></span></span></span>
  </div>

  <div class="type-caption text-muted">Drag the icon to scrub the value</div>
</div>

<style>
[data-part="label"][data-disabled] {
  @apply opacity-50;
}

[data-part="decrement"][data-disabled], [data-part="increment"][data-disabled] {
  @apply cursor-not-allowed opacity-50;
}

[data-part="input"][data-focus] {
  @apply ring-2 ring-border-strong;
}

[data-part="input"][data-invalid] {
  @apply border-strong text-primary;
}

[data-part="input"][data-disabled] {
  @apply opacity-50;
}

[data-part="scrubber"][data-scrubbing] {
  @apply border-strong bg-surface;
}

[data-part="scrubber"][data-disabled] {
  @apply opacity-50;
}
</style>
