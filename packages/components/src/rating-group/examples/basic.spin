<script lang="ts">
import { button } from "@spinjs/components/primitives";
import { rem, ui } from "@spinjs/components/styles";
import { tokens } from "spin/tokens";
import { ratingGroup } from "../rating-group.presentation.ts";

const s = ratingGroup({ value: "3.5", allowHalf: true });
</script>

<div {...s.Root({ base: ui({ marginInline: "auto", width: "full", maxWidth: rem(20), textAlign: "center" }) })}>
  <div {...s.Label({ base: ui({ marginBottom: tokens.spacing[1], textStyle: "lead" }) })}>Product Rating</div>
  <div class={ui({ marginBottom: tokens.spacing[4], textStyle: "body", color: tokens.color.text_muted })}>How would you rate this product?</div>
  <div {...s.Control({ base: ui({ display: "inline-flex", alignItems: "center", gap: tokens.spacing[1] }) })}>
    <template for={s.getItems()} as={row} key={row}>
      <span {...s.Item(row, {
        base: `${button({ tone: "bare" })} ${ui({ display: "grid", height: tokens.spacing[8], width: tokens.spacing[8], cursor: "pointer", placeItems: "center", borderRadius: tokens.radius.md, color: tokens.color.border_strong, transitionProperty: "all", textStyle: "body" })}`,
        highlighted: ui({ scale: 1.1, color: tokens.color.semantic.warning }),
        disabled: ui({ cursor: "not-allowed", opacity: 0.5 }),
        readonly: ui({ cursor: "default" }),
      })}>
        <span class={ui({ position: "relative" })}
          aria-hidden="true">★︎<span class={ui({ position: "absolute", insetBlock: 0, right: 0, width: "1/2", overflow: "hidden" })} show={s.getItemState(row).half}><span class={ui({ position: "absolute", top: 0, right: 0, color: tokens.color.border_strong })}>★︎</span></span></span>
      </span>
    </template>
  </div>
  <input {...s.HiddenInput()} />
  <div class={ui({ paddingTop: tokens.spacing[2] })} show={s.value > 0}>
    <div
      class={ui({ textStyle: "label" })}>You rated this {s.value} star<span show={s.value !== 1}>s</span></div>
    <div class={ui({ textStyle: "caption", color: tokens.color.text_muted })}
      show={s.value - s.value % 1 === 1}>Poor</div>
    <div class={ui({ textStyle: "caption", color: tokens.color.text_muted })}
      show={s.value - s.value % 1 === 2}>Fair</div>
    <div class={ui({ textStyle: "caption", color: tokens.color.text_muted })}
      show={s.value - s.value % 1 === 3}>Good</div>
    <div class={ui({ textStyle: "caption", color: tokens.color.text_muted })}
      show={s.value - s.value % 1 === 4}>Very Good</div>
    <div class={ui({ textStyle: "caption", color: tokens.color.text_muted })}
      show={s.value - s.value % 1 === 5}>Excellent</div>
  </div>
</div>
