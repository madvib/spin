<script lang="ts">
import { numberInput } from "../number-input.presentation.ts";

const s = numberInput({
  defaultValue: "15",
  step: "0.1",
  min: "0",
  max: "100",
});
</script>

<div {...s.Root({ base: "w-full" })}>
  <div class="mb-1 flex items-center justify-between gap-2">
    <label {...s.Label({
      base: "transition-opacity duration-fast ease-decelerate",
      disabled: "opacity-50",
    })}>Discount Rate</label>
    <span {...s.ValueText({ base: "type-caption text-muted tabular-nums transition-colors duration-fast" })}>{s.value}</span>
  </div>

  <div {...s.Control({ base: "flex items-center gap-2" })}>
    <button {...s.DecrementTrigger({
      base: "secondary icon s-sm",
      disabled: "cursor-not-allowed opacity-50",
    })}><span aria-hidden="true"><span class="i-lucide-minus type-caption" aria-hidden="true"></span></span></button>
    <input {...s.Input({
      base: "w-[5rem] tabular-nums",
      disabled: "opacity-50",
      focused: "ring-2 ring-border-strong",
      invalid: "border-strong text-primary",
    })} />
    <button {...s.IncrementTrigger({
      base: "secondary icon s-sm",
      disabled: "cursor-not-allowed opacity-50",
    })}><span aria-hidden="true"><span class="i-lucide-plus type-caption" aria-hidden="true"></span></span></button>
  </div>

  <div class="type-caption text-muted">Enter a value between 0% and 100%</div>
</div>
