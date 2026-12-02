<script lang="ts">
import { slider } from "../slider.presentation.ts";

const sub = slider({ value: [70], orientation: "vertical" });
const low = slider({ value: [55], orientation: "vertical" });
const mid = slider({ value: [45], orientation: "vertical" });
const high = slider({ value: [65], orientation: "vertical" });
const air = slider({ value: [80], orientation: "vertical" });
</script>

<div
  class="mx-auto w-full max-w-md rounded-lg border bg-surface-raised p-4">
  <div class="mb-3 flex items-center justify-between">
    <span class="type-label">5-Band Equalizer</span>
    <span class="type-caption text-muted">Studio Preset</span>
  </div>
  <div class="grid grid-cols-5 gap-4">
    <div {...sub.Root({ base: "flex flex-col items-center gap-2" })}>
      <span class="type-code text-muted">{sub.getThumbValue(0)}</span>
      <div {...sub.Control({ base: "relative flex h-36 w-4 touch-none flex-col items-center select-none" })}>
        <div {...sub.Track({ base: "relative w-2 flex-1 overflow-hidden rounded-full bg-surface-sunken" })}>
          <div {...sub.Range({ base: "absolute inset-x-0 rounded-full bg-primary" })}></div>
        </div>
        <template for={sub.getThumbIndexes()} as={row} key={row}>
          <span {...sub.Thumb(row, {
            base: "absolute left-1/2 -mb-2 -ml-2 h-4 w-4 rounded-full border-2 border-solid border-primary bg-surface",
            focused: "ring-2 ring-border-strong",
            dragging: "scale-110",
            disabled: "opacity-50",
          })}></span>
          <input {...sub.HiddenInput(row)} />
        </template>
      </div>
      <span {...sub.Label({ base: "text-muted" })}>60Hz</span>
    </div>
    <div {...low.Root({ base: "flex flex-col items-center gap-2" })}>
      <span class="type-code text-muted">{low.getThumbValue(0)}</span>
      <div {...low.Control({ base: "relative flex h-36 w-4 touch-none flex-col items-center select-none" })}>
        <div {...low.Track({ base: "relative w-2 flex-1 overflow-hidden rounded-full bg-surface-sunken" })}>
          <div {...low.Range({ base: "absolute inset-x-0 rounded-full bg-primary" })}></div>
        </div>
        <template for={low.getThumbIndexes()} as={row} key={row}>
          <span {...low.Thumb(row, {
            base: "absolute left-1/2 -mb-2 -ml-2 h-4 w-4 rounded-full border-2 border-solid border-primary bg-surface",
            focused: "ring-2 ring-border-strong",
            dragging: "scale-110",
            disabled: "opacity-50",
          })}></span>
          <input {...low.HiddenInput(row)} />
        </template>
      </div>
      <span {...low.Label({ base: "text-muted" })}>250Hz</span>
    </div>
    <div {...mid.Root({ base: "flex flex-col items-center gap-2" })}>
      <span class="type-code text-muted">{mid.getThumbValue(0)}</span>
      <div {...mid.Control({ base: "relative flex h-36 w-4 touch-none flex-col items-center select-none" })}>
        <div {...mid.Track({ base: "relative w-2 flex-1 overflow-hidden rounded-full bg-surface-sunken" })}>
          <div {...mid.Range({ base: "absolute inset-x-0 rounded-full bg-primary" })}></div>
        </div>
        <template for={mid.getThumbIndexes()} as={row} key={row}>
          <span {...mid.Thumb(row, {
            base: "absolute left-1/2 -mb-2 -ml-2 h-4 w-4 rounded-full border-2 border-solid border-primary bg-surface",
            focused: "ring-2 ring-border-strong",
            dragging: "scale-110",
            disabled: "opacity-50",
          })}></span>
          <input {...mid.HiddenInput(row)} />
        </template>
      </div>
      <span {...mid.Label({ base: "text-muted" })}>1kHz</span>
    </div>
    <div {...high.Root({ base: "flex flex-col items-center gap-2" })}>
      <span class="type-code text-muted">{high.getThumbValue(0)}</span>
      <div {...high.Control({ base: "relative flex h-36 w-4 touch-none flex-col items-center select-none" })}>
        <div {...high.Track({ base: "relative w-2 flex-1 overflow-hidden rounded-full bg-surface-sunken" })}>
          <div {...high.Range({ base: "absolute inset-x-0 rounded-full bg-primary" })}></div>
        </div>
        <template for={high.getThumbIndexes()} as={row} key={row}>
          <span {...high.Thumb(row, {
            base: "absolute left-1/2 -mb-2 -ml-2 h-4 w-4 rounded-full border-2 border-solid border-primary bg-surface",
            focused: "ring-2 ring-border-strong",
            dragging: "scale-110",
            disabled: "opacity-50",
          })}></span>
          <input {...high.HiddenInput(row)} />
        </template>
      </div>
      <span {...high.Label({ base: "text-muted" })}>4kHz</span>
    </div>
    <div {...air.Root({ base: "flex flex-col items-center gap-2" })}>
      <span class="type-code text-muted">{air.getThumbValue(0)}</span>
      <div {...air.Control({ base: "relative flex h-36 w-4 touch-none flex-col items-center select-none" })}>
        <div {...air.Track({ base: "relative w-2 flex-1 overflow-hidden rounded-full bg-surface-sunken" })}>
          <div {...air.Range({ base: "absolute inset-x-0 rounded-full bg-primary" })}></div>
        </div>
        <template for={air.getThumbIndexes()} as={row} key={row}>
          <span {...air.Thumb(row, {
            base: "absolute left-1/2 -mb-2 -ml-2 h-4 w-4 rounded-full border-2 border-solid border-primary bg-surface",
            focused: "ring-2 ring-border-strong",
            dragging: "scale-110",
            disabled: "opacity-50",
          })}></span>
          <input {...air.HiddenInput(row)} />
        </template>
      </div>
      <span {...air.Label({ base: "text-muted" })}>16kHz</span>
    </div>
  </div>
</div>
