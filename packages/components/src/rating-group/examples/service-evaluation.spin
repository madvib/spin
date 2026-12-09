<script lang="ts">
import { button } from "@spinjs/components/primitives";
import { ui } from "@spinjs/components/styles";
import { tokens } from "spin/tokens";
import { ratingGroup } from "../rating-group.presentation.ts";

const s = ratingGroup({ value: "4", count: 5 });
</script>

<div {...s.Root({ base: ui({ marginInline: "auto", width: "full", maxWidth: tokens.breakpoint.sm, borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[4], boxShadow: tokens.shadow.sm }) })}>
  <div class={ui({ marginBottom: tokens.spacing[3], display: "flex", alignItems: "center", justifyContent: "between" })}>
    <div>
      <strong {...s.Label({ base: ui({ fontWeight: 600 }) })}>Support Quality</strong>
      <p class={ui({ color: tokens.color.text_muted })}>How was your recent support interaction?</p>
    </div>
    <span
      class={ui({ borderRadius: tokens.radius.full, backgroundColor: tokens.color.surface, paddingInline: tokens.spacing[3], paddingBlock: tokens.spacing[1], textStyle: "code" })}>{s.value} / {s.count}</span>
  </div>
  <div {...s.Control({ base: ui({ display: "inline-flex", gap: tokens.spacing[1] }) })}>
    <template for={s.getItems()} as={row} key={row}>
      <span {...s.Item(row, {
        base: `${button({ tone: "bare" })} ${ui({ display: "grid", height: tokens.spacing[8], width: tokens.spacing[8], cursor: "pointer", placeItems: "center", borderRadius: tokens.radius.md, color: tokens.color.border_strong, transitionProperty: "all", textStyle: "body" })}`,
        highlighted: ui({ scale: 1.1, color: tokens.color.semantic.info }),
        disabled: ui({ cursor: "not-allowed", opacity: 0.5 }),
      })}>
        <span class={ui({ position: "relative" })} aria-hidden="true">★︎</span>
      </span>
    </template>
  </div>
  <input {...s.HiddenInput()} />
</div>
