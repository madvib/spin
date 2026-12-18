<script lang="ts">
import { linearGradient, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "studio-ui/tokens";
import { colorPicker } from "@spinjs/spin/machines";

const color = colorPicker({
  value: "#3b82f6",
  format: "hex",
  inline: true,
});
</script>

<div {...color.Root({ base: ui({ width: "full", borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[4] }) })}>
  <div class={ui({ marginBottom: tokens.spacing[3], display: "flex", alignItems: "center", justifyContent: "between", gap: tokens.spacing[2] })}>
    <span {...color.Label()}><slot name="label">Colour</slot></span>
    <span {...color.ValueText({ base: ui({ borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface, paddingInline: tokens.spacing[2], paddingBlock: tokens.spacing[1], textStyle: "code" }) })}>{color.valueAsString}</span>
  </div>
  <div {...color.Content({ base: ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[3] }) })}>
    <div {...color.Area({ base: ui({ position: "relative", height: tokens.spacing[40], width: "full", borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border }) })}>
      <div {...color.AreaBackground({ base: ui({ position: "absolute", inset: 0, borderRadius: tokens.radius.md }) })}>
        <div
          class={ui({ position: "absolute", inset: 0, borderRadius: tokens.radius.md, backgroundImage: linearGradient("to right", [tokens.color.white], ["transparent"]) })}
        ></div>
        <div
          class={ui({ position: "absolute", inset: 0, borderRadius: tokens.radius.md, backgroundImage: linearGradient("to top", [tokens.color.black], ["transparent"]) })}
        ></div>
      </div>
      <div {...color.AreaThumb({ base: ui({ position: "absolute", height: tokens.spacing[4], width: tokens.spacing[4], borderRadius: tokens.radius.full, borderWidth: tokens.border.width_2, borderStyle: "solid", borderColor: tokens.color.on_primary, boxShadow: tokens.shadow.lg }) })}></div>
    </div>
    <div {...color.ChannelSlider({ channel: "hue" }, { base: ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] }) })}>
      <span {...color.ChannelSliderLabel({ channel: "hue" }, { base: ui({ width: tokens.spacing[12], textStyle: "caption", color: tokens.color.text_muted }) })}>Hue</span>
      <div {...color.ChannelSliderTrack({ channel: "hue" }, { base: ui({ position: "relative", height: tokens.spacing[3], flex: 1, borderRadius: tokens.radius.full, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border }) })}>
        <div {...color.ChannelSliderThumb({ channel: "hue" }, { base: ui({ position: "absolute", height: tokens.spacing[4], width: tokens.spacing[4], borderRadius: tokens.radius.full, borderWidth: tokens.border.width_2, borderStyle: "solid", borderColor: tokens.color.on_primary, boxShadow: tokens.shadow.lg }) })}></div>
      </div>
    </div>
    <div class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] })}>
      <input {...color.ChannelInput({ channel: "hex" }, { base: ui({ width: "full" }) })} />
    </div>
    <input type="hidden" {...color.HiddenInput()} />
  </div>
</div>
