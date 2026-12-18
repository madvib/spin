<script lang="ts">
import { button } from "@spinjs/spin/primitives";
import { cx, outset, rem, ui } from "@spinjs/spin";
import { tokens } from "@spinjs/theme/tokens";
import { carousel } from "@spinjs/spin/machines";

const car = carousel({
  allowMouseDrag: true,
  items: [
    { value: "one", label: "One", content: "First." },
    {
      value: "two",
      label: "Two",
      content: "Second.",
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
          class={ui({ display: "flex", minHeight: rem(6), flexDirection: "column", alignItems: "center", justifyContent: "center", borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface, padding: tokens.spacing[4], textAlign: "center" })}>
          <div class={ui({ textStyle: "label" })}>{row.label}</div>
          <div class={ui({ textStyle: "caption", color: tokens.color.text_muted, marginTop: tokens.spacing[1] })}>{row.content}</div>
        </div>
      </div>
    </template>
  </div>

  <div {...car.Control({ base: ui({ display: "flex", alignItems: "center", justifyContent: "between", gap: tokens.spacing[2], paddingTop: tokens.spacing[3] }) })}>
    <button {...car.PrevTrigger({
      base: cx(button({ tone: "ghost", size: "sm" }), ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1, states: { disabled: { cursor: "not-allowed" } } })),
      focused: ui({ boxShadow: outset(0, 0, 0, 2, tokens.color.border_strong) }),
    })}>‹</button>
    <template for={car.getProgressRows()} as={row} key={row.value}>
      <span {...car.ProgressText({ base: ui({ textStyle: "caption", color: tokens.color.text_muted }) })}>{row.value}</span>
    </template>
    <button {...car.NextTrigger({
      base: cx(button({ tone: "ghost", size: "sm" }), ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1, states: { disabled: { cursor: "not-allowed" } } })),
      focused: ui({ boxShadow: outset(0, 0, 0, 2, tokens.color.border_strong) }),
    })}>›</button>
  </div>
</div>
