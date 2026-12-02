<script lang="ts">
import { slider } from "../slider.presentation.ts";

const s = slider({ value: [50], orientation: "vertical" });
</script>

<div {...s.Root({ base: "mx-auto flex w-full max-w-md justify-center" })}>
  <div {...s.Control({ base: "relative flex h-[16rem] w-4 touch-none flex-col items-center select-none" })}>
    <div {...s.Track({ base: "relative w-2 flex-1 overflow-hidden rounded-full bg-surface-sunken" })}>
      <div {...s.Range({ base: "absolute inset-x-0 rounded-full bg-primary" })}></div>
    </div>
    <template for={s.getThumbIndexes()} as={row} key={row}>
      <span {...s.Thumb(row, {
        base: "absolute left-1/2 -mb-2 -ml-2 h-4 w-4 rounded-full border-2 border-solid border-primary bg-surface",
        focused: "ring-2 ring-border-strong",
        dragging: "scale-110",
        disabled: "opacity-50",
      })}></span>
      <input {...s.HiddenInput(row)} />
    </template>
  </div>
</div>
