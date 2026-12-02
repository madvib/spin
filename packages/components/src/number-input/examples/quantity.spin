<script lang="ts">
import { numberInput } from "../number-input.presentation.ts";

const s = numberInput({ defaultValue: "1", step: "1", min: "0" });
</script>

<div {...s.Root({ base: "w-full" })}>
  <div class="mb-1 flex items-center justify-between gap-2">
    <label {...s.Label({
      base: "transition-opacity duration-fast ease-decelerate",
      disabled: "opacity-50",
    })}>Amount</label>
    <span {...s.ValueText({ base: "type-caption text-muted tabular-nums transition-colors duration-fast" })}>{s.value}</span>
  </div>

  <div {...s.Control({
    base: "relative inline-flex h-7 w-full items-center overflow-hidden rounded-md border type-body whitespace-nowrap transition-all duration-fast ease-decelerate focus-within:ring-2 focus-within:ring-border-strong",
    disabled: "opacity-50",
  })}>
    <button {...s.DecrementTrigger({
      base: "secondary icon s-sm",
      disabled: "cursor-not-allowed opacity-50",
    })}><span aria-hidden="true"><span class="i-lucide-minus type-caption" aria-hidden="true"></span></span></button>
    <input {...s.Input({
      base: "bare h-full w-full grow text-center tabular-nums",
      disabled: "opacity-50",
      focused: "ring-0",
    })} />
    <button {...s.IncrementTrigger({
      base: "secondary icon s-sm",
      disabled: "cursor-not-allowed opacity-50",
    })}><span aria-hidden="true"><span class="i-lucide-plus type-caption" aria-hidden="true"></span></span></button>
  </div>

  <div class="type-caption text-muted">Enter number of items</div>
</div>
