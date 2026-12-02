<script lang="ts">
import { numberInput } from "../number-input.presentation.ts";

const s = numberInput({ defaultValue: "42", step: "1" });
</script>

<div {...s.Root({ base: "w-64 max-w-full" })}>
  <div class="mb-1 flex items-center justify-between gap-2">
    <label {...s.Label({
      base: "transition-opacity duration-fast ease-decelerate",
      disabled: "opacity-50",
    })}>Interactive Value</label>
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

  <div {...s.Scrubber({
    base: "relative mt-2 h-[1.25rem] select-none touch-none rounded-md border bg-surface-raised transition-colors duration-fast ease-decelerate",
    disabled: "opacity-50",
    scrubbing: "border-strong bg-surface",
  })}>
    <span
      class="pointer-events-none absolute inset-0 flex items-center justify-center gap-1 type-caption text-muted transition-opacity duration-fast ease-decelerate"
      aria-hidden="true"><span class="i-lucide-chevron-left type-caption" aria-hidden="true"></span><span class="i-lucide-chevron-right type-caption" aria-hidden="true"></span></span>
    <span {...s.Cursor({
      base: "pointer-events-none fixed z-50 h-5 w-5 rounded-md border bg-surface-raised text-center type-caption shadow-lg transition-opacity duration-fast ease-decelerate",
    })}><span aria-hidden="true"><span class="i-lucide-move-horizontal type-caption" aria-hidden="true"></span></span></span>
  </div>

  <div class="type-caption text-muted">Drag the icon to scrub the value</div>
</div>
