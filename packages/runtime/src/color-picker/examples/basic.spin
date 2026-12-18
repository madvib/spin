<!-- reconstructed from the canonical element -->
<script lang="ts">
import { icon, linearGradient } from "@spinjs/spinnaret/runtime";
import { button, field, label } from "@spinjs/spin/primitives";
import { rem, ui } from "@spinjs/spin";
import { tokens } from "@spinjs/theme/tokens";
import { colorPicker } from "@spinjs/spin/machines";

const color = colorPicker({
  value: "#3b82f6",
  disabled: false,
  name: "",
});
</script>
<div {...color.Root({ base: ui({ width: "full" }) })}>
  <label {...color.Label({
    base: `${label()} ${ui({ display: "block", transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate })}`,
    disabled: ui({ opacity: 0.5, cursor: "not-allowed" }),
  })}>Color</label>

  <div {...color.Control({ base: ui({ position: "relative", display: "flex", alignItems: "center", gap: tokens.spacing[2] }) })}>
    <button {...color.Trigger({
      base: `${button({ tone: "secondary", size: "sm" })} ${ui({ display: "grid", height: tokens.spacing[7], width: tokens.spacing[10], placeItems: "center" })}`,
      disabled: ui({ cursor: "not-allowed", opacity: 0.6 }),
    })}><span {...color.Swatch({ value: color.valueAsString }, { base: ui({ height: tokens.spacing[4], width: tokens.spacing[8], borderRadius: tokens.radius.sm, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border }) })} aria-hidden="true"></span></button>
    <span {...color.ValueText({ base: ui({ textStyle: "code", transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }) })}>{color.valueAsString}</span>
    <button {...color.EyeDropperTrigger({ base: `${button({ tone: "ghost", size: "sm" })} ${ui({ minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1, display: "grid", height: tokens.spacing[7], width: tokens.spacing[7], placeItems: "center" })}` })}><span class={`${icon("pipette", { size: "sm" })} ${ui({ textStyle: "code" })}`} aria-hidden="true"></span></button>
    <div {...color.Positioner({
      base: ui({ position: "absolute", left: 0, top: "full", zIndex: tokens.z_index.dropdown, marginTop: tokens.spacing[1], width: "full", maxWidth: rem(16), transformOrigin: "top", borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[3], boxShadow: tokens.shadow.lg, transitionProperty: "default", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }),
      closed: ui({ pointerEvents: "none", visibility: "invisible", scale: 0.95, opacity: 0 }),
    })}>
      <div {...color.Content({ base: ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[3] }) })}>
        <div {...color.Area({ base: ui({ position: "relative", height: tokens.spacing[40], width: "full", borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border }) })}>
          <div {...color.AreaBackground({ base: ui({ position: "absolute", inset: 0, borderRadius: tokens.radius.md }) })}>
            <div class={ui({ position: "absolute", inset: 0, borderRadius: tokens.radius.md, backgroundImage: linearGradient("to right", [tokens.color.white], ["transparent"]) })}></div>
            <div class={ui({ position: "absolute", inset: 0, borderRadius: tokens.radius.md, backgroundImage: linearGradient("to top", [tokens.color.black], ["transparent"]) })}></div>
          </div>
          <div {...color.AreaThumb({ base: ui({ position: "absolute", height: tokens.spacing[4], width: tokens.spacing[4], borderRadius: tokens.radius.full, borderWidth: tokens.border.width_2, borderStyle: "solid", borderColor: tokens.color.border, boxShadow: tokens.shadow.lg, transitionProperty: ["transform"], transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }) })}></div>
        </div>
        <div {...color.ChannelSlider({ channel: "hue" }, { base: ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] }) })}>
          <span {...color.ChannelSliderLabel({ channel: "hue" }, { base: ui({ width: tokens.spacing[12], textStyle: "caption", color: tokens.color.text_muted }) })}>Hue</span>
          <div {...color.ChannelSliderTrack({ channel: "hue" }, { base: ui({ position: "relative", height: tokens.spacing[3], flex: 1, borderRadius: tokens.radius.full, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border }) })}>
            <div {...color.ChannelSliderThumb({ channel: "hue" }, { base: ui({ position: "absolute", height: tokens.spacing[4], width: tokens.spacing[4], borderRadius: tokens.radius.full, borderWidth: tokens.border.width_2, borderStyle: "solid", borderColor: tokens.color.border, boxShadow: tokens.shadow.lg }) })}></div>
          </div>
          <span {...color.ChannelSliderValueText({ channel: "hue" }, { base: ui({ width: tokens.spacing[14], flexShrink: 0, textAlign: "right", textStyle: "code", color: tokens.color.text_muted }) })}>{color.getChannelValue("hue")}</span>
        </div>
        <div {...color.ChannelSlider({ channel: "alpha" }, { base: ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] }) })}>
          <span {...color.ChannelSliderLabel({ channel: "alpha" }, { base: ui({ width: tokens.spacing[12], textStyle: "caption", color: tokens.color.text_muted }) })}>Alpha</span>
          <div {...color.ChannelSliderTrack({ channel: "alpha" }, { base: ui({ position: "relative", height: tokens.spacing[3], flex: 1, borderRadius: tokens.radius.full, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border }) })}>
            <div {...color.ChannelSliderThumb({ channel: "alpha" }, { base: ui({ position: "absolute", height: tokens.spacing[4], width: tokens.spacing[4], borderRadius: tokens.radius.full, borderWidth: tokens.border.width_2, borderStyle: "solid", borderColor: tokens.color.border, boxShadow: tokens.shadow.lg }) })}></div>
          </div>
          <span {...color.ChannelSliderValueText({ channel: "alpha" }, { base: ui({ width: tokens.spacing[14], flexShrink: 0, textAlign: "right", textStyle: "code", color: tokens.color.text_muted }) })}>{color.getChannelValue("alpha")}</span>
        </div>
        <div class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] })}>
          <input {...color.ChannelInput({ channel: "hex" }, { base: `${field({})} ${ui({ minWidth: 0, flex: 1, width: "auto" })}` })} />
          <select {...color.FormatSelect({ base: ui({ width: "auto", flexShrink: 0 }) })}>
            <option value="hex">hex</option>
            <option value="rgb">rgb</option>
            <option value="hsl">hsl</option>
            <option value="hsb">hsb</option>
          </select>
        </div>
        <input type="hidden" {...color.HiddenInput()} />
      </div>
    </div>
  </div>
</div>
