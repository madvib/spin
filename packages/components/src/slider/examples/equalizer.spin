<script lang="ts">
import { neg, outset, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
import { slider } from "../slider.presentation.ts";

const sub = slider({ value: [70], orientation: "vertical" });
const low = slider({ value: [55], orientation: "vertical" });
const mid = slider({ value: [45], orientation: "vertical" });
const high = slider({ value: [65], orientation: "vertical" });
const air = slider({ value: [80], orientation: "vertical" });
</script>

<div
  class={ui({ marginInline: "auto", width: "full", maxWidth: tokens.breakpoint.md, borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[4] })}>
  <div class={ui({ marginBottom: tokens.spacing[3], display: "flex", alignItems: "center", justifyContent: "between" })}>
    <span class={ui({ textStyle: "label" })}>5-Band Equalizer</span>
    <span class={ui({ textStyle: "caption", color: tokens.color.text_muted })}>Studio Preset</span>
  </div>
  <div class={ui({ display: "grid", gridTemplateColumns: 5, gap: tokens.spacing[4] })}>
    <div {...sub.Root({ base: ui({ display: "flex", flexDirection: "column", alignItems: "center", gap: tokens.spacing[2] }) })}>
      <span class={ui({ textStyle: "code", color: tokens.color.text_muted })}>{sub.getThumbValue(0)}</span>
      <div {...sub.Control({ base: ui({ position: "relative", display: "flex", height: tokens.spacing[36], width: tokens.spacing[4], touchAction: "none", flexDirection: "column", alignItems: "center", userSelect: "none" }) })}>
        <div {...sub.Track({ base: ui({ position: "relative", width: tokens.spacing[2], flex: 1, overflow: "hidden", borderRadius: tokens.radius.full, backgroundColor: tokens.color.surface_sunken }) })}>
          <div {...sub.Range({ base: ui({ position: "absolute", insetInline: 0, borderRadius: tokens.radius.full, backgroundColor: tokens.color.primary }) })}></div>
        </div>
        <template for={sub.getThumbIndexes()} as={row} key={row}>
          <span {...sub.Thumb(row, {
            base: ui({ position: "absolute", left: "1/2", marginBottom: neg(tokens.spacing[2]), marginLeft: neg(tokens.spacing[2]), height: tokens.spacing[4], width: tokens.spacing[4], borderRadius: tokens.radius.full, borderWidth: tokens.border.width_2, borderStyle: "solid", borderColor: tokens.color.border, borderStyle: "solid", borderColor: tokens.color.primary, backgroundColor: tokens.color.surface }),
            focused: ui({ boxShadow: outset(0, 0, 0, 2, tokens.color.border_strong) }),
            dragging: ui({ scale: 1.1 }),
            disabled: ui({ opacity: 0.5 }),
          })}></span>
          <input {...sub.HiddenInput(row)} />
        </template>
      </div>
      <span {...sub.Label({ base: ui({ color: tokens.color.text_muted }) })}>60Hz</span>
    </div>
    <div {...low.Root({ base: ui({ display: "flex", flexDirection: "column", alignItems: "center", gap: tokens.spacing[2] }) })}>
      <span class={ui({ textStyle: "code", color: tokens.color.text_muted })}>{low.getThumbValue(0)}</span>
      <div {...low.Control({ base: ui({ position: "relative", display: "flex", height: tokens.spacing[36], width: tokens.spacing[4], touchAction: "none", flexDirection: "column", alignItems: "center", userSelect: "none" }) })}>
        <div {...low.Track({ base: ui({ position: "relative", width: tokens.spacing[2], flex: 1, overflow: "hidden", borderRadius: tokens.radius.full, backgroundColor: tokens.color.surface_sunken }) })}>
          <div {...low.Range({ base: ui({ position: "absolute", insetInline: 0, borderRadius: tokens.radius.full, backgroundColor: tokens.color.primary }) })}></div>
        </div>
        <template for={low.getThumbIndexes()} as={row} key={row}>
          <span {...low.Thumb(row, {
            base: ui({ position: "absolute", left: "1/2", marginBottom: neg(tokens.spacing[2]), marginLeft: neg(tokens.spacing[2]), height: tokens.spacing[4], width: tokens.spacing[4], borderRadius: tokens.radius.full, borderWidth: tokens.border.width_2, borderStyle: "solid", borderColor: tokens.color.border, borderStyle: "solid", borderColor: tokens.color.primary, backgroundColor: tokens.color.surface }),
            focused: ui({ boxShadow: outset(0, 0, 0, 2, tokens.color.border_strong) }),
            dragging: ui({ scale: 1.1 }),
            disabled: ui({ opacity: 0.5 }),
          })}></span>
          <input {...low.HiddenInput(row)} />
        </template>
      </div>
      <span {...low.Label({ base: ui({ color: tokens.color.text_muted }) })}>250Hz</span>
    </div>
    <div {...mid.Root({ base: ui({ display: "flex", flexDirection: "column", alignItems: "center", gap: tokens.spacing[2] }) })}>
      <span class={ui({ textStyle: "code", color: tokens.color.text_muted })}>{mid.getThumbValue(0)}</span>
      <div {...mid.Control({ base: ui({ position: "relative", display: "flex", height: tokens.spacing[36], width: tokens.spacing[4], touchAction: "none", flexDirection: "column", alignItems: "center", userSelect: "none" }) })}>
        <div {...mid.Track({ base: ui({ position: "relative", width: tokens.spacing[2], flex: 1, overflow: "hidden", borderRadius: tokens.radius.full, backgroundColor: tokens.color.surface_sunken }) })}>
          <div {...mid.Range({ base: ui({ position: "absolute", insetInline: 0, borderRadius: tokens.radius.full, backgroundColor: tokens.color.primary }) })}></div>
        </div>
        <template for={mid.getThumbIndexes()} as={row} key={row}>
          <span {...mid.Thumb(row, {
            base: ui({ position: "absolute", left: "1/2", marginBottom: neg(tokens.spacing[2]), marginLeft: neg(tokens.spacing[2]), height: tokens.spacing[4], width: tokens.spacing[4], borderRadius: tokens.radius.full, borderWidth: tokens.border.width_2, borderStyle: "solid", borderColor: tokens.color.border, borderStyle: "solid", borderColor: tokens.color.primary, backgroundColor: tokens.color.surface }),
            focused: ui({ boxShadow: outset(0, 0, 0, 2, tokens.color.border_strong) }),
            dragging: ui({ scale: 1.1 }),
            disabled: ui({ opacity: 0.5 }),
          })}></span>
          <input {...mid.HiddenInput(row)} />
        </template>
      </div>
      <span {...mid.Label({ base: ui({ color: tokens.color.text_muted }) })}>1kHz</span>
    </div>
    <div {...high.Root({ base: ui({ display: "flex", flexDirection: "column", alignItems: "center", gap: tokens.spacing[2] }) })}>
      <span class={ui({ textStyle: "code", color: tokens.color.text_muted })}>{high.getThumbValue(0)}</span>
      <div {...high.Control({ base: ui({ position: "relative", display: "flex", height: tokens.spacing[36], width: tokens.spacing[4], touchAction: "none", flexDirection: "column", alignItems: "center", userSelect: "none" }) })}>
        <div {...high.Track({ base: ui({ position: "relative", width: tokens.spacing[2], flex: 1, overflow: "hidden", borderRadius: tokens.radius.full, backgroundColor: tokens.color.surface_sunken }) })}>
          <div {...high.Range({ base: ui({ position: "absolute", insetInline: 0, borderRadius: tokens.radius.full, backgroundColor: tokens.color.primary }) })}></div>
        </div>
        <template for={high.getThumbIndexes()} as={row} key={row}>
          <span {...high.Thumb(row, {
            base: ui({ position: "absolute", left: "1/2", marginBottom: neg(tokens.spacing[2]), marginLeft: neg(tokens.spacing[2]), height: tokens.spacing[4], width: tokens.spacing[4], borderRadius: tokens.radius.full, borderWidth: tokens.border.width_2, borderStyle: "solid", borderColor: tokens.color.border, borderStyle: "solid", borderColor: tokens.color.primary, backgroundColor: tokens.color.surface }),
            focused: ui({ boxShadow: outset(0, 0, 0, 2, tokens.color.border_strong) }),
            dragging: ui({ scale: 1.1 }),
            disabled: ui({ opacity: 0.5 }),
          })}></span>
          <input {...high.HiddenInput(row)} />
        </template>
      </div>
      <span {...high.Label({ base: ui({ color: tokens.color.text_muted }) })}>4kHz</span>
    </div>
    <div {...air.Root({ base: ui({ display: "flex", flexDirection: "column", alignItems: "center", gap: tokens.spacing[2] }) })}>
      <span class={ui({ textStyle: "code", color: tokens.color.text_muted })}>{air.getThumbValue(0)}</span>
      <div {...air.Control({ base: ui({ position: "relative", display: "flex", height: tokens.spacing[36], width: tokens.spacing[4], touchAction: "none", flexDirection: "column", alignItems: "center", userSelect: "none" }) })}>
        <div {...air.Track({ base: ui({ position: "relative", width: tokens.spacing[2], flex: 1, overflow: "hidden", borderRadius: tokens.radius.full, backgroundColor: tokens.color.surface_sunken }) })}>
          <div {...air.Range({ base: ui({ position: "absolute", insetInline: 0, borderRadius: tokens.radius.full, backgroundColor: tokens.color.primary }) })}></div>
        </div>
        <template for={air.getThumbIndexes()} as={row} key={row}>
          <span {...air.Thumb(row, {
            base: ui({ position: "absolute", left: "1/2", marginBottom: neg(tokens.spacing[2]), marginLeft: neg(tokens.spacing[2]), height: tokens.spacing[4], width: tokens.spacing[4], borderRadius: tokens.radius.full, borderWidth: tokens.border.width_2, borderStyle: "solid", borderColor: tokens.color.border, borderStyle: "solid", borderColor: tokens.color.primary, backgroundColor: tokens.color.surface }),
            focused: ui({ boxShadow: outset(0, 0, 0, 2, tokens.color.border_strong) }),
            dragging: ui({ scale: 1.1 }),
            disabled: ui({ opacity: 0.5 }),
          })}></span>
          <input {...air.HiddenInput(row)} />
        </template>
      </div>
      <span {...air.Label({ base: ui({ color: tokens.color.text_muted }) })}>16kHz</span>
    </div>
  </div>
</div>
