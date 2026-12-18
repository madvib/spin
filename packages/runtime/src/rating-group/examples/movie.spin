<script lang="ts">
import { button } from "@spinjs/spin/primitives";
import { ui } from "@spinjs/spin";
import { tokens } from "@spinjs/theme/tokens";
import { ratingGroup } from "@spinjs/spin/machines";

const rate = ratingGroup({ value: "0", allowHalf: true });
</script>

<div {...rate.Root({ base: ui({ marginInline: "auto", width: "full", maxWidth: tokens.breakpoint.sm, borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface }) })}>
  <div class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[3], borderBottomWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, padding: tokens.spacing[4] })}>
    <div
      class={ui({ display: "grid", height: tokens.spacing[14], width: tokens.spacing[10], placeItems: "center", borderRadius: tokens.radius.md, backgroundColor: tokens.color.primary, color: tokens.color.on_primary })}
      aria-hidden="true">▶</div>
    <div>
      <strong class={ui({ fontWeight: 600 })}>The Great Adventure</strong>
      <p class={ui({ color: tokens.color.text_muted })}>Action • Adventure • 2024</p>
    </div>
  </div>
  <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[4], padding: tokens.spacing[4] })}>
    <div>
      <div {...rate.Label({ base: ui({ marginBottom: tokens.spacing[2], display: "block", textStyle: "caption-emphasized" }) })}>Rate this movie</div>
      <div {...rate.Control({ base: ui({ display: "inline-flex" }) })}>
        <template for={rate.getItems()} as={row} key={row}>
          <span {...rate.Item(row, {
            base: `${button({ tone: "bare" })} ${ui({ display: "grid", height: tokens.spacing[8], width: tokens.spacing[8], cursor: "pointer", placeItems: "center", borderRadius: tokens.radius.md, color: tokens.color.border_strong, transitionProperty: "all", textStyle: "body" })}`,
            highlighted: ui({ scale: 1.1, color: tokens.color.primary }),
            disabled: ui({ cursor: "not-allowed", opacity: 0.5 }),
          })}>
            <span class={ui({ position: "relative" })}
              aria-hidden="true">★︎<span class={ui({ position: "absolute", insetBlock: 0, right: 0, width: "1/2", overflow: "hidden" })} show={rate.getItemState(row).half}><span class={ui({ position: "absolute", top: 0, right: 0, color: tokens.color.border_strong })}>★︎</span></span></span>
          </span>
        </template>
      </div>
      <input {...rate.HiddenInput()} />
      <p class={ui({ color: tokens.color.text_muted })}
        show={rate.value > 0}>You rated this {rate.value} out of 5 stars</p>
    </div>
    <div class={ui({ display: "flex", gap: tokens.spacing[2] })}>
      <button type="button" class={button({ tone: "primary" })}
        id="rt-trailer">Watch Trailer</button>
      <button type="button" class={button({})} id="rt-list">Add to List</button>
    </div>
    <p class={ui({ color: tokens.color.text_muted })} id="rt-note"></p>
  </div>
</div>
