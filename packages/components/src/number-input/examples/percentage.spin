<script lang="ts">
import { numberInput } from "../number-input.presentation.ts";

const machine = numberInput({
  defaultValue: "15",
  step: "0.1",
  min: "0",
  max: "100",
});
</script>

<div class="w-full" {...machine.getRootProps()}>
  <div class="mb-1 flex items-center justify-between gap-2">
    <label
      class="transition-opacity duration-fast ease-decelerate"
      {...machine.getLabelProps()}>Discount Rate</label>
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

  <div class="type-caption text-muted">Enter a value between 0% and 100%</div>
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
</style>
