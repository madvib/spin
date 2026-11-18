<!-- reconstructed from the canonical element -->
<script lang="ts">
import { colorPicker } from "../color-picker.presentation.ts";

const s = colorPicker({
  value: "#3b82f6",
  disabled: false,
  name: "",
});
</script>
<div {...s.Root({ base: "w-full" })}>
  <label {...s.Label({
    base: "block transition-colors duration-fast ease-decelerate",
    disabled: "opacity-50 cursor-not-allowed",
  })}>Color</label>

  <div {...s.Control({ base: "relative flex items-center gap-2" })}>
    <button {...s.Trigger({
      base: "secondary s-sm grid h-7 w-10 place-items-center",
      disabled: "cursor-not-allowed opacity-60",
    })}><span {...s.Swatch({ value: s.valueAsString }, { base: "h-4 w-8 rounded-sm border" })} aria-hidden="true"></span></button>
    <span {...s.ValueText({ base: "type-code transition-colors duration-fast ease-decelerate" })}>{s.valueAsString}</span>
    <button {...s.EyeDropperTrigger({ base: "ghost icon s-sm grid h-7 w-7 place-items-center" })}><span class="i-lucide-pipette type-code" aria-hidden="true"></span></button>
    <div {...s.Positioner({
      base: "absolute left-0 top-full z-dropdown mt-1 w-full max-w-[16rem] origin-top rounded-lg border bg-surface-raised p-3 shadow-lg transition duration-fast ease-decelerate",
      closed: "pointer-events-none invisible scale-95 opacity-0",
    })}>
      <div {...s.Content({ base: "flex flex-col gap-3" })}>
        <div {...s.Area({ base: "relative h-40 w-full rounded-md border" })}>
          <div {...s.AreaBackground({ base: "absolute inset-0 rounded-md" })}>
            <div class="absolute inset-0 rounded-md"
              style="background-image: linear-gradient(to right, #fff, rgba(255, 255, 255, 0))"
            ></div>
            <div class="absolute inset-0 rounded-md"
              style="background-image: linear-gradient(to top, #000, rgba(0, 0, 0, 0))"
            ></div>
          </div>
          <div {...s.AreaThumb({ base: "absolute h-4 w-4 rounded-full border-2 border-solid border-on-primary shadow-lg transition-transform duration-fast ease-decelerate" })}></div>
        </div>
        <div {...s.ChannelSlider({ channel: "hue" }, { base: "flex items-center gap-2" })}>
          <span {...s.ChannelSliderLabel({ channel: "hue" }, { base: "w-12 type-caption text-muted" })}>Hue</span>
          <div {...s.ChannelSliderTrack({ channel: "hue" }, { base: "relative h-3 flex-1 rounded-full border" })}>
            <div {...s.ChannelSliderThumb({ channel: "hue" }, { base: "absolute h-4 w-4 rounded-full border-2 border-solid border-on-primary shadow-lg" })}></div>
          </div>
          <span {...s.ChannelSliderValueText({ channel: "hue" }, { base: "w-14 shrink-0 text-right type-code text-muted" })}>{s.getChannelValue("hue")}</span>
        </div>
        <div {...s.ChannelSlider({ channel: "alpha" }, { base: "flex items-center gap-2" })}>
          <span {...s.ChannelSliderLabel({ channel: "alpha" }, { base: "w-12 type-caption text-muted" })}>Alpha</span>
          <div {...s.ChannelSliderTrack({ channel: "alpha" }, { base: "relative h-3 flex-1 rounded-full border" })}>
            <div {...s.ChannelSliderThumb({ channel: "alpha" }, { base: "absolute h-4 w-4 rounded-full border-2 border-solid border-on-primary shadow-lg" })}></div>
          </div>
          <span {...s.ChannelSliderValueText({ channel: "alpha" }, { base: "w-14 shrink-0 text-right type-code text-muted" })}>{s.getChannelValue("alpha")}</span>
        </div>
        <div class="flex items-center gap-2">
          <input {...s.ChannelInput({ channel: "hex" }, { base: "min-w-0 flex-1" })} />
          <select {...s.FormatSelect({ base: "h-7" })}>
            <option value="hex">hex</option>
            <option value="rgb">rgb</option>
            <option value="hsl">hsl</option>
            <option value="hsb">hsb</option>
          </select>
        </div>
        <input type="hidden" {...s.HiddenInput()} />
      </div>
    </div>
  </div>
</div>
