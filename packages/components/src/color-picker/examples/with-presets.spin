<script lang="ts">
import { colorPicker } from "../color-picker.presentation.ts";

const s = colorPicker({
  value: "#3b82f6",
  inline: true,
});
</script>
<div {...s.Root({ base: "mx-auto w-full max-w-[16rem] rounded-lg border bg-surface-raised p-4 shadow-sm" })}>
  <div class="mb-3 flex items-center justify-between">
    <label {...s.Label()}>Brand Swatches</label>
    <span {...s.ValueText({ base: "type-code text-muted" })}>{s.valueAsString}</span>
  </div>
  <div {...s.Content({ base: "flex flex-col gap-3" })}>
    <div {...s.Area({ base: "relative h-36 w-full rounded-md border" })}>
      <div {...s.AreaBackground({ base: "absolute inset-0 rounded-md" })}>
        <div class="absolute inset-0 rounded-md"
          style="background-image: linear-gradient(to right, #fff, rgba(255, 255, 255, 0))"></div>
        <div class="absolute inset-0 rounded-md"
          style="background-image: linear-gradient(to top, #000, rgba(0, 0, 0, 0))"></div>
      </div>
      <div {...s.AreaThumb({ base: "absolute h-4 w-4 rounded-full border-2 border-solid border-on-primary shadow-lg" })}></div>
    </div>
    <div {...s.SwatchGroup({ base: "grid grid-cols-6 gap-2" })}>
      <button {...s.SwatchTrigger({ value: "#ef4444" }, { base: "bare h-6 w-6 rounded-md border" })}></button>
      <button {...s.SwatchTrigger({ value: "#f59e0b" }, { base: "bare h-6 w-6 rounded-md border" })}></button>
      <button {...s.SwatchTrigger({ value: "#10b981" }, { base: "bare h-6 w-6 rounded-md border" })}></button>
      <button {...s.SwatchTrigger({ value: "#3b82f6" }, { base: "bare h-6 w-6 rounded-md border" })}></button>
      <button {...s.SwatchTrigger({ value: "#8b5cf6" }, { base: "bare h-6 w-6 rounded-md border" })}></button>
      <button {...s.SwatchTrigger({ value: "#ec4899" }, { base: "bare h-6 w-6 rounded-md border" })}></button>
    </div>
    <input type="hidden" {...s.HiddenInput()} />
  </div>
</div>
