<script lang="ts">
import { button } from "@spinjs/components/primitives";
import { cx, div, outset, pct, rem, scale, sub, ui } from "@spinjs/components/styles";
import { tokens } from "spin/tokens";
import { carousel } from "../carousel.presentation.ts";

const s = carousel({
  allowMouseDrag: true,
  slidesPerPage: 2,
  items: [
    { value: "mtn", tag: "Elevation", label: "Mountain Adventure", content: "Thin air, steep lines." },
    { value: "ocean", tag: "Pacific", label: "Ocean Views", content: "Salt, fog, gulls." },
    { value: "forest", tag: "Redwoods", label: "Forest Escape", content: "Tall trees, soft light." },
    { value: "urban", tag: "Downtown", label: "Urban Explorer", content: "Vibrant city culture." },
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
        base: ui({ width: div(sub(pct(100), rem(0.5)), 2), flexShrink: 0, minWidth: 0, scrollSnapAlign: "start", transitionProperty: ["opacity"], transitionDuration: tokens.motion.duration.base, transitionTimingFunction: tokens.motion.easing.standard, opacity: 0.5 }),
        inView: ui({ opacity: 1 }),
      })}>
        <div
          class={ui({ display: "flex", minHeight: rem(8), flexDirection: "column", justifyContent: "between", borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface, padding: tokens.spacing[4] })}>
          <span class={ui({ textStyle: "code", color: tokens.color.primary })}>{row.tag}</span>
          <div class={ui({ marginTop: tokens.spacing[3] })}>
            <div class={ui({ textStyle: "label" })}>{row.label}</div>
            <div class={ui({ marginTop: tokens.spacing[1], textStyle: "caption", color: tokens.color.text_muted })}>{row.content}</div>
          </div>
        </div>
      </div>
    </template>
  </div>

  <div {...s.AutoplayProgress({
    base: ui({ marginTop: tokens.spacing[2], height: tokens.spacing[1], overflow: "hidden", borderRadius: tokens.radius.full, backgroundColor: tokens.color.surface_raised, opacity: 0, transitionProperty: ["opacity"], transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.standard, pointerEvents: "none" }),
    playing: ui({ opacity: 1 }),
  })}>
    <div {...s.AutoplayProgressFill({
      base: ui({ height: "full", width: "full", borderRadius: tokens.radius.full, backgroundColor: tokens.color.primary, transformOrigin: "left", scale: scale(0, 1), transitionProperty: ["transform", "translate", "scale", "rotate"], transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.standard }),
      playing: ui({ scale: scale(1, 1) }),
    })}></div>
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
          base: cx(button({ tone: "bare" }), ui({ aspectRatio: 1, textStyle: "label", height: tokens.spacing[2], borderRadius: tokens.radius.full, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, transitionProperty: "all", transitionDuration: tokens.motion.duration.base, transitionTimingFunction: tokens.motion.easing.standard })),
          current: ui({ width: tokens.spacing[4], backgroundColor: tokens.color.primary, borderColor: "transparent" }),
          focused: ui({ boxShadow: outset(0, 0, 0, 2, tokens.color.border_strong) }),
        })}></button>
      </template>
    </div>
    <button {...s.AutoplayTrigger({
      base: cx(button({ tone: "ghost", size: "sm" }), ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1 })),
      disabled: ui({ cursor: "not-allowed" }),
      playing: ui({ color: tokens.color.primary }),
      focused: ui({ boxShadow: outset(0, 0, 0, 2, tokens.color.border_strong) }),
    })}>▶</button>
    <template for={s.getProgressRows()} as={row} key={row.value}>
      <span {...s.ProgressText({ base: ui({ textStyle: "caption", color: tokens.color.text_muted }) })}>{row.value}</span>
    </template>
    <button {...s.NextTrigger({
      base: cx(button({ tone: "ghost", size: "sm" }), ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1 })),
      disabled: ui({ cursor: "not-allowed" }),
      focused: ui({ boxShadow: outset(0, 0, 0, 2, tokens.color.border_strong) }),
    })}>›</button>
  </div>
</div>
