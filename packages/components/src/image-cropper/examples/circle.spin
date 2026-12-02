<script lang="ts">
import { imageCropper } from "../image-cropper.presentation.ts";

const machine = imageCropper({ cropShape: "circle" });
</script>
<div {...machine.Root({ base: "w-full" })}>
  <div {...machine.Viewport({
    base: "relative h-60 w-full touch-none overflow-hidden rounded-lg border bg-surface-sunken select-none transition-colors duration-fast ease-decelerate",
  })}>
    <div {...machine.Image({
      base: "absolute inset-0 flex flex-col items-center justify-center gap-2 bg-surface-raised text-muted",
    })}>
      <span class="i-lucide-image icon-lg text-primary" aria-hidden="true"></span>
      <span class="type-caption">Drag to reposition the circular selection</span>
    </div>
    <div {...machine.Selection({
      base: "absolute border-2 border-solid border-primary duration-fast ease-decelerate",
      circle: "rounded-full",
    })}>
      <div {...machine.Grid({ axis: "horizontal" }, {
        base: "pointer-events-none absolute inset-0",
      })}>
        <div
          class="absolute inset-x-0 top-1/3 border-t border-on-primary"></div>
        <div
          class="absolute inset-x-0 top-2/3 border-t border-on-primary"></div>
      </div>
      <div {...machine.Grid({ axis: "vertical" }, {
        base: "pointer-events-none absolute inset-0",
      })}>
        <div
          class="absolute inset-y-0 left-1/3 border-l border-on-primary"></div>
        <div
          class="absolute inset-y-0 left-2/3 border-l border-on-primary"></div>
      </div>
      <template for={machine.handles} as={row} key={row}>
        <div {...machine.Handle({ position: row }, {
          base: "absolute h-3 w-3 border border-solid border-on-primary bg-primary",
          circle: "rounded-full",
        })}></div>
      </template>
    </div>
  </div>
</div>
