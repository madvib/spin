<script lang="ts">
import { rem, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
import { hoverCard } from "@spinjs/components/hover-card";

const card = hoverCard();
</script>

<span {...card.Root({ base: ui({ display: "inline-flex", alignItems: "center" }) })}>
<span {...card.Trigger({ base: ui({ display: "inline-flex", height: tokens.spacing[8], alignItems: "center", justifyContent: "center", paddingInline: tokens.spacing[2], color: tokens.color.text_muted, transitionProperty: "colors", states: { hover: { backgroundColor: tokens.color.surface_sunken } } }) })}>
  <slot name="badge"></slot>
</span>
<div {...card.Content({ base: ui({ position: "fixed", zIndex: tokens.z_index.dropdown, margin: 0, width: "max-content", maxWidth: rem(20), borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[3], boxShadow: tokens.shadow.lg }) })}>
  <slot name="card"></slot>
</div>
</span>
