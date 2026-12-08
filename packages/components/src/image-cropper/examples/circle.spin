<script lang="ts">
import { icon } from "spin/icons";
import { cx, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
import { imageCropper } from "../image-cropper.presentation.ts";

const machine = imageCropper({ cropShape: "circle" });
</script>
<div {...machine.Root({ base: ui({ width: "full" }) })}>
  <div {...machine.Viewport({
    base: ui({ position: "relative", height: tokens.spacing[60], width: "full", touchAction: "none", overflow: "hidden", borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_sunken, userSelect: "none", transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }),
  })}>
    <div {...machine.Image({
      base: ui({ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: tokens.spacing[2], backgroundColor: tokens.color.surface_raised, color: tokens.color.text_muted }),
    })}>
      <span class={`${cx(icon("image", { size: "sm" }), "icon-lg")} ${ui({ color: tokens.color.primary })}`} aria-hidden="true"></span>
      <span class={ui({ textStyle: "caption" })}>Drag to reposition the circular selection</span>
    </div>
    <div {...machine.Selection({
      base: ui({ position: "absolute", borderWidth: tokens.border.width_2, borderStyle: "solid", borderColor: tokens.color.border, borderStyle: "solid", borderColor: tokens.color.primary, transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }),
      circle: "rounded-full",
    })}>
      <div {...machine.Grid({ axis: "horizontal" }, {
        base: ui({ pointerEvents: "none", position: "absolute", inset: 0 }),
      })}>
        <div
          class={ui({ position: "absolute", insetInline: 0, top: "1/3", borderTopWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, borderColor: tokens.color.on_primary })}></div>
        <div
          class={ui({ position: "absolute", insetInline: 0, top: "2/3", borderTopWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, borderColor: tokens.color.on_primary })}></div>
      </div>
      <div {...machine.Grid({ axis: "vertical" }, {
        base: ui({ pointerEvents: "none", position: "absolute", inset: 0 }),
      })}>
        <div
          class={ui({ position: "absolute", insetBlock: 0, left: "1/3", borderLeftWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, borderColor: tokens.color.on_primary })}></div>
        <div
          class={ui({ position: "absolute", insetBlock: 0, left: "2/3", borderLeftWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, borderColor: tokens.color.on_primary })}></div>
      </div>
      <template for={machine.handles} as={row} key={row}>
        <div {...machine.Handle({ position: row }, {
          base: ui({ position: "absolute", height: tokens.spacing[3], width: tokens.spacing[3], borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, borderStyle: "solid", borderColor: tokens.color.on_primary, backgroundColor: tokens.color.primary }),
          circle: "rounded-full",
        })}></div>
      </template>
    </div>
  </div>
</div>
