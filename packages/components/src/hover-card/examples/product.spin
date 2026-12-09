<script lang="ts">
import { icon } from "spin/icons";
import { button } from "@spinjs/components/primitives";
import { cx, rem, ui } from "@spinjs/components/styles";
import { tokens } from "spin/tokens";
import { hoverCard } from "../hover-card.controller-def.ts";

const ctl = hoverCard();
</script>

<div {...ctl.Root({ base: ui({ display: "flex", alignItems: "center", gap: tokens.spacing[4], padding: tokens.spacing[6] }) })}>
  <span {...ctl.Trigger({ base: ui({ display: "block", height: rem(8), width: rem(8), cursor: "pointer", overflow: "hidden", borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_sunken }) })}>
    <span
      class={ui({ display: "grid", height: "full", width: "full", placeItems: "center", transitionProperty: ["transform"], states: { hover: { scale: 1.05 } } })}
      aria-hidden="true"><span class={cx(icon("headphones", { size: "sm" }), "icon-lg")}></span></span>
  </span>

  <div {...ctl.Content({ base: ui({ position: "fixed", margin: 0, maxWidth: rem(20), width: "full", overflow: "hidden", borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, boxShadow: tokens.shadow.lg, maxWidth: rem(20) }) })}>
    <div class={ui({ display: "grid", aspectRatio: 1, width: "full", placeItems: "center", backgroundColor: tokens.color.surface_sunken })}>
      <span class={cx(icon("headphones", { size: "sm" }), "icon-lg")}
        aria-hidden="true"></span>
    </div>
    <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[4], padding: tokens.spacing[4] })}>
      <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2] })}>
        <h3>Premium Wireless Headphones</h3>
        <p class={ui({ color: tokens.color.text_muted })}>High-quality wireless headphones with active noise cancellation and 30-hour battery life.</p>
      </div>
      <div class={ui({ display: "flex", alignItems: "center", justifyContent: "between" })}>
        <p>$299</p>
        <p class={ui({ color: tokens.color.text_muted })}>★★★★☆ (4.8)</p>
      </div>
      <button class={`${button({ size: "sm" })} ${ui({ width: "full" })}`}>Add to Cart</button>
    </div>
  </div>
</div>
