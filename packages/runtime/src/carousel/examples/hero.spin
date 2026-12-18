<script lang="ts">
import { button } from "@spinjs/spin/primitives";
import { cx, outset, rem, ui } from "@spinjs/spin";
import { tokens } from "@spinjs/theme/tokens";
import { carousel } from "@spinjs/spin/machines";

const car = carousel({
  allowMouseDrag: true,
  items: [
    {
      value: "h1",
      tag: "Featured Release",
      label: "Discover Amazing Places",
      content: "Explore the world's most beautiful destinations.",
    },
    {
      value: "h2",
      tag: "Expedition",
      label: "Adventure Awaits",
      content: "Peaks, trails, and thin air.",
    },
    {
      value: "h3",
      tag: "Deep Time",
      label: "Journey Beyond",
      content: "Red rock canyons and quiet horizons.",
    },
  ],
});
</script>

<div {...car.Root({ base: ui({ position: "relative", marginInline: "auto", width: "full", maxWidth: tokens.breakpoint.sm, borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[4] }) })}>
  <div {...car.ItemGroup({
    base: ui({ display: "flex", gap: tokens.spacing[2], paddingBlock: tokens.spacing[1], scrollSnapType: "x mandatory", overflowX: "auto", scrollBehavior: "smooth", cursor: "grab", userSelect: "none" }),
    dragging: ui({ cursor: "grabbing", scrollSnapType: "none" }),
  })}>
    <template for={car.getItemIndexes()} as={row} key={row.value}>
      <div {...car.Item(row, {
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

  <div {...car.Control({ base: ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[1], paddingTop: tokens.spacing[3] }) })}>
    <div {...car.IndicatorGroup({ base: ui({ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: tokens.spacing[1] }) })}>
      <template for={car.getItemIndexes()} as={row} key={row.value}>
        <button {...car.Indicator(row, {
          base: cx(button({ tone: "bare" }), ui({ width: tokens.spacing[7], height: tokens.spacing[8], borderRadius: tokens.radius.control, color: tokens.color.border_strong, transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast })),
          current: ui({ backgroundColor: tokens.color.selected, color: tokens.color.primary }),
          focused: ui({ boxShadow: outset(0, 0, 0, 2, tokens.color.border_strong) }),
        })}><span aria-hidden="true" class={ui({ display: "block", width: tokens.spacing[4], height: tokens.spacing[4], borderRadius: tokens.radius.full, backgroundColor: "currentColor", pointerEvents: "none" })}></span></button>
      </template>
    </div>
    <div class={ui({ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "between", gap: tokens.spacing[1] })}>
      <div class={ui({ display: "flex", alignItems: "center" })}>
      <button {...car.PrevTrigger({
        base: cx(button({ tone: "ghost", size: "sm" }), ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1, states: { disabled: { cursor: "not-allowed" } } })),
        focused: ui({ boxShadow: outset(0, 0, 0, 2, tokens.color.border_strong) }),
      })}>‹</button>
      </div>
      <div class={ui({ display: "flex", alignItems: "center", justifyContent: "end", gap: tokens.spacing[1] })}>
      <button {...car.NextTrigger({
        base: cx(button({ tone: "ghost", size: "sm" }), ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1, states: { disabled: { cursor: "not-allowed" } } })),
        focused: ui({ boxShadow: outset(0, 0, 0, 2, tokens.color.border_strong) }),
      })}>›</button>
      </div>
    </div>
  </div>
</div>
