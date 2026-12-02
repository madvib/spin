<script lang="ts">
import { slider } from "../slider.presentation.ts";

const s = slider({ value: [50] });
</script>

<div {...s.Root({ base: "mx-auto w-full max-w-md" })}>
  <div {...s.ValueText({
    base: "mb-4 type-code text-muted",
    focused: "text-primary",
  })}>{s.valueText}</div>
  <div {...s.Control({ base: "relative flex h-4 w-full touch-none items-center select-none" })}>
    <div {...s.Track({ base: "relative h-2 w-full overflow-hidden rounded-full bg-surface-sunken" })}>
      <div {...s.Range({ base: "absolute inset-y-0 rounded-full bg-primary" })}></div>
    </div>
    <template for={s.getThumbIndexes()} as={row} key={row}>
      <span {...s.Thumb(row, {
        base: "bare absolute top-1/2 -mt-2 -ml-2 h-4 w-4 rounded-full border-2 border-solid border-primary bg-surface",
        focused: "ring-2 ring-border-strong",
        dragging: "scale-110",
        disabled: "opacity-50",
      })}></span>
      <input {...s.HiddenInput(row)} />
    </template>
  </div>
</div>
