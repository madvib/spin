<!-- reconstructed from the canonical element -->
<script lang="ts">
import { colorPicker } from "../color-picker.presentation.ts";

const machine = colorPicker({
  value: "#3b82f6",
  disabled: false,
  name: "",
});
</script>
<div class="w-full" {...machine.getRootProps()}>
  <label
    class="block transition-colors duration-fast ease-decelerate"
    {...machine.getLabelProps()}
  >Color</label>

  <div class="relative flex items-center gap-2" {...machine.getControlProps()}>
    <button
      class="secondary s-sm grid h-7 w-10 place-items-center"
      {...machine.getTriggerProps()}
    ><span aria-hidden="true" class="h-4 w-8 rounded-sm border" {...machine.getSwatchProps({ value: machine.valueAsString })}> </span></button>
    <span
      class="type-code transition-colors duration-fast ease-decelerate"
      {...machine.getValueTextProps()}
    >{machine.valueAsString}</span>
    <button
      class="ghost icon s-sm grid h-7 w-7 place-items-center"
      {...machine.getEyeDropperTriggerProps()}
    ><span class="i-lucide-pipette type-code" aria-hidden="true"></span></button>
    <div
      class="absolute left-0 top-full z-dropdown mt-1 w-full max-w-[16rem] origin-top rounded-lg border bg-surface-raised p-3 shadow-lg transition duration-fast ease-decelerate"
      {...machine.getPositionerProps()}
    >
      <div class="flex flex-col gap-3" {...machine.getContentProps()}>
        <div
          class="relative h-40 w-full rounded-md border"
          {...machine.getAreaProps()}
        >
          <div class="absolute inset-0 rounded-md"
            {...machine.getAreaBackgroundProps()}>
            <div
              class="absolute inset-0 rounded-md"
              style="background-image: linear-gradient(to right, #fff, rgba(255, 255, 255, 0))"
            ></div>
            <div
              class="absolute inset-0 rounded-md"
              style="background-image: linear-gradient(to top, #000, rgba(0, 0, 0, 0))"
            ></div>
          </div>
          <div
            class="absolute h-4 w-4 rounded-full border-2 border-solid border-on-primary shadow-lg transition-transform duration-fast ease-decelerate"
            {...machine.getAreaThumbProps()}
          ></div>
        </div>
        <div class="flex items-center gap-2"
          {...machine.getChannelSliderProps({ channel: "hue" })}>
          <span class="w-12 type-caption text-muted"
            {...machine.getChannelSliderLabelProps({ channel: "hue" })}>Hue</span>
          <div
            class="relative h-3 flex-1 rounded-full border"
            {...machine.getChannelSliderTrackProps({ channel: "hue" })}
          >
            <div
              class="absolute h-4 w-4 rounded-full border-2 border-solid border-on-primary shadow-lg"
              {...machine.getChannelSliderThumbProps({ channel: "hue" })}
            ></div>
          </div>
          <span class="w-14 shrink-0 text-right type-code text-muted"
            {...machine.getChannelSliderValueTextProps({ channel: "hue" })}>{machine.getChannelValue("hue")}</span>
        </div>
        <div class="flex items-center gap-2"
          {...machine.getChannelSliderProps({ channel: "alpha" })}>
          <span class="w-12 type-caption text-muted"
            {...machine.getChannelSliderLabelProps({ channel: "alpha" })}>Alpha</span>
          <div
            class="relative h-3 flex-1 rounded-full border"
            {...machine.getChannelSliderTrackProps({ channel: "alpha" })}
          >
            <div
              class="absolute h-4 w-4 rounded-full border-2 border-solid border-on-primary shadow-lg"
              {...machine.getChannelSliderThumbProps({ channel: "alpha" })}
            ></div>
          </div>
          <span class="w-14 shrink-0 text-right type-code text-muted"
            {...machine.getChannelSliderValueTextProps({ channel: "alpha" })}>{machine.getChannelValue("alpha")}</span>
        </div>
        <div class="flex items-center gap-2">
          <input
            class="min-w-0 flex-1"
            {...machine.getChannelInputProps({ channel: "hex" })}
          />
          <select
            class="h-7"
            {...machine.getFormatSelectProps()}
          >
            <option value="hex">hex</option>
            <option value="rgb">rgb</option>
            <option value="hsl">hsl</option>
            <option value="hsb">hsb</option>
          </select>
        </div>
        <input type="hidden" {...machine.getHiddenInputProps()} />
      </div>
    </div>
  </div>
</div>

<style>
[data-part="label"][data-disabled] {
  @apply opacity-50 cursor-not-allowed;
}

[data-part="trigger"][data-disabled] {
  @apply cursor-not-allowed opacity-60;
}

[data-part="positioner"]:not([data-state="open"]) {
  @apply pointer-events-none invisible scale-95 opacity-0;
}
</style>
