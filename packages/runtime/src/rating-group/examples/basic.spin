<script lang="ts">
import { button } from "@spinjs/spin/primitives";
import { rem, ui } from "@spinjs/spin";
import { tokens } from "@spinjs/theme/tokens";
import { ratingGroup } from "@spinjs/spin/machines";

const rate = ratingGroup({ value: "3.5", allowHalf: true });
</script>

<div {...rate.Root({ base: ui({ marginInline: "auto", width: "full", maxWidth: rem(20), textAlign: "center" }) })}>
  <div {...rate.Label({ base: ui({ marginBottom: tokens.spacing[1], textStyle: "lead" }) })}>Product Rating</div>
  <div class={ui({ marginBottom: tokens.spacing[4], textStyle: "body", color: tokens.color.text_muted })}>How would you rate this product?</div>
  <div {...rate.Control({ base: ui({ display: "inline-flex", alignItems: "center", gap: tokens.spacing[1] }) })}>
    <template for={rate.getItems()} as={row} key={row}>
      <span {...rate.Item(row, {
        base: `${button({ tone: "bare" })} ${ui({ display: "grid", height: tokens.spacing[8], width: tokens.spacing[8], cursor: "pointer", placeItems: "center", borderRadius: tokens.radius.md, color: tokens.color.border_strong, transitionProperty: "all", textStyle: "body" })}`,
        highlighted: ui({ scale: 1.1, color: tokens.color.semantic.warning }),
        disabled: ui({ cursor: "not-allowed", opacity: 0.5 }),
        readonly: ui({ cursor: "default" }),
      })}>
        <span class={ui({ position: "relative" })}
          aria-hidden="true">★︎<span class={ui({ position: "absolute", insetBlock: 0, right: 0, width: "1/2", overflow: "hidden" })} show={rate.getItemState(row).half}><span class={ui({ position: "absolute", top: 0, right: 0, color: tokens.color.border_strong })}>★︎</span></span></span>
      </span>
    </template>
  </div>
  <input {...rate.HiddenInput()} />
  <div class={ui({ paddingTop: tokens.spacing[2] })} show={rate.value > 0}>
    <div
      class={ui({ textStyle: "label" })}>You rated this {rate.value} star<span show={rate.value !== 1}>s</span></div>
    <div class={ui({ textStyle: "caption", color: tokens.color.text_muted })}
      show={rate.value - rate.value % 1 === 1}>Poor</div>
    <div class={ui({ textStyle: "caption", color: tokens.color.text_muted })}
      show={rate.value - rate.value % 1 === 2}>Fair</div>
    <div class={ui({ textStyle: "caption", color: tokens.color.text_muted })}
      show={rate.value - rate.value % 1 === 3}>Good</div>
    <div class={ui({ textStyle: "caption", color: tokens.color.text_muted })}
      show={rate.value - rate.value % 1 === 4}>Very Good</div>
    <div class={ui({ textStyle: "caption", color: tokens.color.text_muted })}
      show={rate.value - rate.value % 1 === 5}>Excellent</div>
  </div>
</div>
