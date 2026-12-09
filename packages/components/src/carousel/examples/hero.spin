<script lang="ts">
import { button } from "@spinjs/components/primitives";
import { cx, outset, rem, ui } from "@spinjs/components/styles";
import { tokens } from "spin/tokens";
import { carousel } from "../carousel.presentation.ts";

const s = carousel({
  allowMouseDrag: true,
  items: [
    { value: "h1", tag: "Featured Release", label: "Discover Amazing Places", content: "Explore the world's most beautiful destinations." },
    { value: "h2", tag: "Expedition", label: "Adventure Awaits", content: "Peaks, trails, and thin air." },
    { value: "h3", tag: "Deep Time", label: "Journey Beyond", content: "Red rock canyons and quiet horizons." },
  ],
});
</script>

<div {...s.Root({ base: ui({ position: "relative", marginInline: "auto", width: "full", maxWidth: tokens.breakpoint.sm, borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[4] }) })}>
  <div {...s.ItemGroup({
    base: ui({ display: "flex", gap: tokens.spacing[2], paddingBlock: tokens.spacing[1], scrollSnapType: "x mandatory", overflowX: "auto", scrollBehavior: "smooth", cursor: "grab", userSelect: "none" }),
    dragging: ui({ cursor: "grabbing", scrollSnapType: "none" }),
  })}>
    <template for={s.getItemIndexes()} as={row} key={row.value}>
      <div {...s.Item(row, {
        base: ui({ width: "full", flexShrink: 0, minWidth: 0, scrollSnapAlign: "start", transitionProperty: ["opacity"], transitionDuration: tokens.motion.duration.base, transitionTimingFunction: tokens.motion.easing.standard, opacity: 0.5 }),
        inView: ui({ opacity: 1 }),
      })}>
        <div
          class={ui({ position: "relative", display: "flex", minHeight: rem(10), flexDirection: "column", justifyContent: "between", borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface, padding: tokens.spacing[6] })}>
          <span class={ui({ width: "fit", borderRadius: tokens.radius.full, backgroundColor: tokens.color.surface_sunken, paddingInline: tokens.spacing[2], paddingBlock: tokens.spacing[1], textStyle: "code", color: tokens.color.primary })}>{row.tag}</span>
          <div class={ui({ marginTop: tokens.spacing[4] })}>
            <div class={ui({ textStyle: "lead" })}>{row.label}</div>
            <div class={ui({ marginTop: tokens.spacing[1], textStyle: "body", color: tokens.color.text_muted })}>{row.content}</div>
          </div>
        </div>
      </div>
    </template>
  </div>

  <div {...s.Control({ base: ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2], paddingTop: tokens.spacing[4] }) })}>
    <button {...s.PrevTrigger({
      base: cx(button({ tone: "ghost", size: "sm" }), ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1 })),
      disabled: ui({ cursor: "not-allowed" }),
      focused: ui({ boxShadow: outset(0, 0, 0, 2, tokens.color.border_strong) }),
    })}>‹</button>
    <div {...s.IndicatorGroup({ base: ui({ display: "flex", flex: 1, alignItems: "center", justifyContent: "center", gap: tokens.spacing[1] }) })}>
      <template for={s.getItemIndexes()} as={row} key={row.value}>
        <button {...s.Indicator(row, {
          base: cx(button({ tone: "bare" }), ui({ aspectRatio: 1, textStyle: "label", height: tokens.spacing[2], borderRadius: tokens.radius.full, padding: 0, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface, transitionProperty: "all", transitionDuration: tokens.motion.duration.base, transitionTimingFunction: tokens.motion.easing.standard })),
          current: ui({ width: tokens.spacing[4], backgroundColor: tokens.color.primary, borderColor: "transparent" }),
          focused: ui({ boxShadow: outset(0, 0, 0, 2, tokens.color.border_strong) }),
        })}></button>
      </template>
    </div>
    <button {...s.NextTrigger({
      base: cx(button({ tone: "ghost", size: "sm" }), ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1 })),
      disabled: ui({ cursor: "not-allowed" }),
      focused: ui({ boxShadow: outset(0, 0, 0, 2, tokens.color.border_strong) }),
    })}>›</button>
  </div>
</div>
