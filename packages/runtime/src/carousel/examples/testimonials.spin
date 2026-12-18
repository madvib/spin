<script lang="ts">
import { icon } from "@spinjs/spinnaret/runtime";
import { button } from "@spinjs/spin/primitives";
import { cx, outset, rem, scale, ui } from "@spinjs/spin";
import { tokens } from "@spinjs/theme/tokens";
import { carousel } from "@spinjs/spin/machines";

const car = carousel({
  allowMouseDrag: true,
  items: [
    {
      value: "sarah",
      initials: "SJ",
      role: "Marketing Director",
      label: "Sarah Johnson",
      content: "Ships on time with zero visual drift across themes.",
    },
    {
      value: "michael",
      initials: "MC",
      role: "Engineering Lead",
      label: "Michael Chen",
      content: "Deterministic state machines and zero flaky selectors.",
    },
    {
      value: "emily",
      initials: "ER",
      role: "Design Systems",
      label: "Emily Rodriguez",
      content: "Every token lands cleanly without one-off overrides.",
    },
  ],
});
</script>

<div {...car.Root({ base: ui({ position: "relative", marginInline: "auto", width: "full", maxWidth: rem(32), borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[4] }) })}>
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
          class={ui({ display: "flex", minHeight: rem(8), flexDirection: "column", alignItems: "center", justifyContent: "center", borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface, padding: tokens.spacing[6], textAlign: "center" })}>
          <span class={`${icon("quote", { size: "lg" })} ${ui({ color: tokens.color.primary })}`}
            aria-hidden="true"></span>
          <p class={ui({ fontStyle: "italic" })}>"{row.content}"</p>
          <div class={ui({ marginTop: tokens.spacing[3], display: "flex", alignItems: "center", justifyContent: "center", gap: tokens.spacing[1] })}
            aria-hidden="true">
            <span class={`${icon("star", { size: "sm" })} ${ui({ textStyle: "code", color: tokens.color.semantic.warning })}`}></span><span class={`${icon("star", { size: "sm" })} ${ui({ textStyle: "code", color: tokens.color.semantic.warning })}`}></span><span class={`${icon("star", { size: "sm" })} ${ui({ textStyle: "code", color: tokens.color.semantic.warning })}`}></span><span class={`${icon("star", { size: "sm" })} ${ui({ textStyle: "code", color: tokens.color.semantic.warning })}`}></span><span class={`${icon("star", { size: "sm" })} ${ui({ textStyle: "code", color: tokens.color.semantic.warning })}`}></span>
          </div>
          <div class={ui({ marginTop: tokens.spacing[3], display: "flex", alignItems: "center", gap: tokens.spacing[2] })}>
            <span class={ui({ display: "grid", height: tokens.spacing[10], width: tokens.spacing[10], flexShrink: 0, placeItems: "center", borderRadius: tokens.radius.full, backgroundColor: tokens.color.primary, textStyle: "caption-emphasized", color: tokens.color.on_primary })}>{row.initials}</span>
            <div class={ui({ textAlign: "left" })}>
              <div class={ui({ textStyle: "label" })}>{row.label}</div>
              <div class={ui({ textStyle: "caption", color: tokens.color.text_muted })}>{row.role}</div>
            </div>
          </div>
        </div>
      </div>
    </template>
  </div>

  <div {...car.AutoplayProgress({
    base: ui({ marginTop: tokens.spacing[2], height: tokens.spacing[1], overflow: "hidden", borderRadius: tokens.radius.full, backgroundColor: tokens.color.surface_raised, opacity: 0, transitionProperty: ["opacity"], transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.standard, pointerEvents: "none" }),
    playing: ui({ opacity: 1 }),
  })}>
    <div {...car.AutoplayProgressFill({
      base: ui({ height: "full", width: "full", borderRadius: tokens.radius.full, backgroundColor: tokens.color.primary, transformOrigin: "left", scale: scale(0, 1), transitionProperty: ["transform", "translate", "scale", "rotate"], transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.standard }),
      playing: ui({ scale: scale(1, 1) }),
    })}></div>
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
      <button {...car.AutoplayTrigger({
        base: cx(button({ tone: "ghost", size: "sm" }), ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1, states: { disabled: { cursor: "not-allowed" } } })),
        playing: ui({ color: tokens.color.primary }),
        focused: ui({ boxShadow: outset(0, 0, 0, 2, tokens.color.border_strong) }),
      })}>▶</button>
      <template for={car.getProgressRows()} as={row} key={row.value}>
        <span {...car.ProgressText({ base: ui({ textStyle: "caption", color: tokens.color.text_muted, whiteSpace: "nowrap" }) })}>{row.value}</span>
      </template>
      <button {...car.NextTrigger({
        base: cx(button({ tone: "ghost", size: "sm" }), ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1, states: { disabled: { cursor: "not-allowed" } } })),
        focused: ui({ boxShadow: outset(0, 0, 0, 2, tokens.color.border_strong) }),
      })}>›</button>
      </div>
    </div>
  </div>
</div>
