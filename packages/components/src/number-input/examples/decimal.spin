<script lang="ts">
import { numberInput } from "../number-input.presentation.ts";

const s = numberInput({ defaultValue: "3.14159", step: "0.001" });
</script>

<div {...s.Root({ base: "w-full" })}>
  <div class="mb-1 flex items-center justify-between gap-2">
    <label {...s.Label({
      base: "transition-opacity duration-fast ease-decelerate",
      disabled: "opacity-50",
    })}>Precision Value</label>
    <span {...s.ValueText({ base: "type-caption text-muted tabular-nums transition-colors duration-fast" })}>{s.value}</span>
  </div>

  <div {...s.Control({ base: "flex items-center gap-2" })}>
    <button {...s.DecrementTrigger({
      base: "secondary icon s-sm",
      disabled: "cursor-not-allowed opacity-50",
    })}><span aria-hidden="true"><span class="inline-block icon-sm i-lucide-minus" aria-hidden="true"></span></span></button>
    <input {...s.Input({
      base: "w-[5rem] tabular-nums",
      disabled: "opacity-50",
      focused: "ring-2 ring-border-strong",
      invalid: "border-strong text-primary",
    })} />
    <button {...s.IncrementTrigger({
      base: "secondary icon s-sm",
      disabled: "cursor-not-allowed opacity-50",
    })}><span aria-hidden="true"><span class="inline-block icon-sm i-lucide-plus" aria-hidden="true"></span></span></button>
  </div>

  <div class="type-caption text-muted">Step: 0.001, up to 5 decimal places</div>
</div>
