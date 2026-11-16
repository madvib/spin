<script lang="ts">
import { numberInput } from "../number-input.presentation.ts";

const machine = numberInput({ defaultValue: "1", step: "1", min: "0" });
</script>

<div class="w-full" {...machine.getRootProps()}>
  <div class="mb-1 flex items-center justify-between gap-2">
    <label
      class="transition-opacity duration-fast ease-decelerate"
      {...machine.getLabelProps()}>Amount</label>
    <span
      class="type-caption text-muted tabular-nums transition-colors duration-fast"
      {...machine.getValueTextProps()}>{machine.value}</span>
  </div>

  <div
    class="relative inline-flex h-7 w-full items-center overflow-hidden rounded-md border type-body whitespace-nowrap transition-all duration-fast ease-decelerate focus-within:ring-2 focus-within:ring-border-strong"
    {...machine.getControlProps()}>
    <button
      class="secondary icon s-sm"
      {...machine.getDecrementTriggerProps()}
    ><span aria-hidden="true"><span class="i-lucide-minus type-caption" aria-hidden="true"></span></span></button>
    <input
      class="bare h-full w-full grow text-center tabular-nums"
      {...machine.getInputProps()}
    />
    <button
      class="secondary icon s-sm"
      {...machine.getIncrementTriggerProps()}
    ><span aria-hidden="true"><span class="i-lucide-plus type-caption" aria-hidden="true"></span></span></button>
  </div>

  <div class="type-caption text-muted">Enter number of items</div>
</div>

<style>
[data-part="label"][data-disabled] {
  @apply opacity-50;
}

[data-part="decrement"][data-disabled], [data-part="increment"][data-disabled] {
  @apply cursor-not-allowed opacity-50;
}

[data-part="input"][data-focus] {
  @apply ring-0;
}

[data-part="control"][data-disabled] {
  @apply opacity-50;
}
</style>
