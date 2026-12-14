<script lang="ts">
import { icon } from "@spinjs/spinnaret/runtime";
import { button } from "@spinjs/runtime/primitives";
import { rem, ui } from "@spinjs/runtime";
import { tokens } from "@spinjs/theme/tokens";
import { hoverCard } from "@spinjs/runtime/hover-card";

const ctl = hoverCard();
</script>

<div {...ctl.Root({ base: ui({ display: "flex", alignItems: "center", gap: tokens.spacing[4], padding: tokens.spacing[6] }) })}>
  <span {...ctl.Trigger({ base: ui({ display: "block", height: rem(8), width: rem(8), cursor: "pointer", overflow: "hidden", borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_sunken }) })}>
    <span
      class={ui({ display: "grid", height: "full", width: "full", placeItems: "center", transitionProperty: ["transform"], states: { hover: { scale: 1.05 } } })}
      aria-hidden="true"><span class={icon("headphones", { size: "lg" })}></span></span>
  </span>

  <div {...ctl.Content({ base: ui({ position: "fixed", margin: 0, maxWidth: rem(20), width: "full", overflow: "hidden", borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, boxShadow: tokens.shadow.lg }) })}>
    <div class={ui({ display: "grid", aspectRatio: 1, width: "full", placeItems: "center", backgroundColor: tokens.color.surface_sunken })}>
      <span class={icon("headphones", { size: "lg" })}
        aria-hidden="true"></span>
    </div>
    <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[4], padding: tokens.spacing[4] })}>
      <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2] })}>
        <h3 class={ui({ fontFamily: tokens.element.h3.type.family, fontSize: tokens.element.h3.type.size, fontWeight: tokens.element.h3.type.weight, letterSpacing: tokens.element.h3.type.tracking, lineHeight: tokens.element.h3.type.leading })}>Premium Wireless Headphones</h3>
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
