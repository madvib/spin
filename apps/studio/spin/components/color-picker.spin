<script lang="ts">
import { icon } from "studio-ui/icons";
import { inset, linearGradient, pct, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "studio-ui/tokens";
import { button } from "studio-ui/primitives";
import { colorPicker } from "@spinjs/spin/machines";

export const color = colorPicker({
  value: "#3b82f6",
  format: "hex",
});
</script>

<div {...color.Root({ base: ui({ position: "relative", display: "inline-flex", flexShrink: 0 }) })}>
  <button {...color.Trigger({ base: `${button({ tone: "bare" })} ${ui({ display: "inline-flex", height: tokens.spacing[8], cursor: "pointer", alignItems: "center", gap: tokens.spacing[2], borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface, paddingInline: tokens.spacing[2], states: { hover: { borderColor: tokens.color.primary } } })}` })}>
    <span
      aria-hidden="true"
      {...color.Swatch({ value: color.valueAsString }, { base: ui({ display: "block", height: tokens.spacing[4], width: tokens.spacing[4], flexShrink: 0, borderRadius: tokens.radius.sm, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border }) })}
    ></span>
    <span>Pick color</span>
    <span class={`${icon("pipette", { size: "sm" })} ${ui({ color: tokens.color.text_muted })}`} aria-hidden="true"></span>
    <span {...color.ValueText({ base: ui({ position: "absolute", width: 1, height: 1, overflow: "hidden", whiteSpace: "nowrap", clipPath: inset(pct(50)) }) })}>{color.valueAsString}</span>
  </button>
  <div
    show={color.open}
    {...color.Positioner({
      base: ui({ position: "absolute", left: 0, top: "full", zIndex: tokens.z_index.dropdown, marginTop: tokens.spacing[1], transformOrigin: "top", transitionProperty: "default", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }),
      closed: ui({ pointerEvents: "none", visibility: "invisible", scale: 0.95, opacity: 0 }),
    })}
  >
    <div {...color.Content({ base: ui({ width: tokens.spacing[60], borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[3], boxShadow: tokens.shadow.lg }) })}>
      <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[3] })}>
        <div {...color.Area({ base: ui({ position: "relative", height: tokens.spacing[36], width: "full", borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border }) })}>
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
          <span {...color.ChannelSliderLabel({ channel: "hue" }, { base: ui({ width: tokens.spacing[10], textStyle: "caption", color: tokens.color.text_muted }) })}>Hue</span>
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
  </div>
</div>
