<script lang="ts">
import { button, field } from "@spinjs/spin/primitives";
import { ui } from "@spinjs/spin";
import { tokens } from "@spinjs/theme/tokens";
import { ratingGroup } from "@spinjs/spin/machines";

const rate = ratingGroup({ value: "0", allowHalf: true });
</script>

<div {...rate.Root({ base: ui({ marginInline: "auto", width: "full", maxWidth: tokens.breakpoint.sm, borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface }) })}>
  <div class={ui({ borderBottomWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, padding: tokens.spacing[4] })}>
    <strong class={ui({ fontWeight: 600 })}>Product Review</strong>
    <p
      class={ui({ color: tokens.color.text_muted })}>Share your experience with this product</p>
  </div>
  <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[4], padding: tokens.spacing[4] })}>
    <div>
      <div {...rate.Label({ base: ui({ marginBottom: tokens.spacing[2], display: "block", textStyle: "caption-emphasized" }) })}>Overall Rating</div>
      <div {...rate.Control({ base: ui({ display: "inline-flex" }) })}>
        <template for={rate.getItems()} as={row} key={row}>
          <span {...rate.Item(row, {
            base: `${button({ tone: "bare" })} ${ui({ display: "grid", height: tokens.spacing[8], width: tokens.spacing[8], cursor: "pointer", placeItems: "center", borderRadius: tokens.radius.md, color: tokens.color.border_strong, transitionProperty: "all", textStyle: "body" })}`,
            highlighted: ui({ scale: 1.1, color: tokens.color.semantic.info }),
            disabled: ui({ cursor: "not-allowed", opacity: 0.5 }),
          })}>
            <span class={ui({ position: "relative" })}
              aria-hidden="true">★︎<span class={ui({ position: "absolute", insetBlock: 0, right: 0, width: "1/2", overflow: "hidden" })} show={rate.getItemState(row).half}><span class={ui({ position: "absolute", top: 0, right: 0, color: tokens.color.border_strong })}>★︎</span></span></span>
          </span>
        </template>
      </div>
      <input {...rate.HiddenInput()} />
      <div class={ui({ textStyle: "caption", color: tokens.color.text_muted })} show={rate.value > 0}>
        <span show={rate.value - rate.value % 1 === 1}>Poor</span>
        <span show={rate.value - rate.value % 1 === 2}>Fair</span>
        <span show={rate.value - rate.value % 1 === 3}>Good</span>
        <span show={rate.value - rate.value % 1 === 4}>Very Good</span>
        <span show={rate.value - rate.value % 1 === 5}>Excellent</span>
      </div>
    </div>
    <div>
      <label class={ui({ marginBottom: tokens.spacing[2], display: "block", textStyle: "label" })}
        for="rv-text">Your Review</label>
      <textarea
        class={`${field({})} ${ui({ width: "full" })}`}
        id="rv-text" rows="3"
        placeholder="Share your thoughts about this product..."></textarea>
    </div>
  </div>
  <div class={ui({ borderTopWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, padding: tokens.spacing[4] })}>
    <button type="button" class={button({ tone: "primary" })} id="rv-submit">Submit Review</button>
    <p class={ui({ color: tokens.color.text_muted })} id="rv-note"></p>
  </div>
</div>
