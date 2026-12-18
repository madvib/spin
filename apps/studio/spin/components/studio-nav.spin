<script lang="ts">
import { ch, ui } from "@spinjs/spinnaret/runtime";
import { icon } from "studio-ui/icons";
import { tokens } from "studio-ui/tokens";
import { button } from "studio-ui/primitives";
import { menu } from "@spinjs/spin/machines";

export const m = menu({});
</script>

<div class={ui({ position: "relative", minWidth: 0, flexShrink: 1 })}>
  <button
    aria-label="Navigate"
    data-testid="studio-nav"
    {...m.Trigger({ base: `${button({ tone: "bare" })} ${ui({ display: "inline-flex", height: tokens.spacing[8], width: "full", minWidth: 0, alignItems: "center", gap: tokens.spacing[1], borderRadius: tokens.radius.md, paddingInline: tokens.spacing[2], color: tokens.color.text_muted, transitionProperty: "colors", states: { hover: { backgroundColor: tokens.color.surface } } })}` })}
  >
    <slot name="title"></slot>
    <span {...m.TriggerIndicator({
      base: ui({ display: "inline-block", flexShrink: 0, textStyle: "caption", color: tokens.color.text_muted, transitionProperty: "transform", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }),
      open: ui({ rotate: 180 }),
    })}><span class={icon("chevron-down", { size: "sm" })} aria-hidden="true"></span></span>
  </button>
  <div {...m.Positioner({ base: ui({ position: "absolute", left: 0, zIndex: tokens.z_index.dropdown }) })}>
    <div {...m.Content({ base: ui({ width: ch(65), maxWidth: "100%", borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[3], boxShadow: tokens.shadow.lg }) })}>
      <slot name="cards"></slot>
    </div>
  </div>
</div>
