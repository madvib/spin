<script lang="ts">
import { button } from "@spinjs/spin/primitives";
import { min, neg, rem, sub, ui, vw } from "@spinjs/spin";
import { tokens } from "@spinjs/theme/tokens";
import { tooltip } from "@spinjs/spin/machines";

const t = tooltip();
const chip = ui({
  textStyle: "caption",
  backgroundColor: tokens.color.surface_raised,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  borderRadius: tokens.radius.sm,
  paddingBlock: tokens.spacing[1],
  paddingInline: tokens.spacing[2],
  overflow: "hidden",
  color: tokens.color.text,
  width: "max-content",
});
</script>

<button {...t.Trigger({ base: button({ tone: "secondary", size: "sm" }) })}>Hover me</button>

<tooltip {...t.Content({ base: `${chip} ${ui({ position: "fixed", margin: 0, maxWidth: min(rem(16), sub(vw(100), rem(2))) })}` })}>
  <span aria-hidden="true" class={ui({ position: "absolute", top: neg(tokens.spacing[1]), left: "1/2", height: tokens.spacing[2], width: tokens.spacing[2], rotate: 45, borderBottomWidth: 0, borderRightWidth: 0, borderLeftWidth: tokens.border.width, borderTopWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised })}></span>
  A hint with a pointing arrow.
</tooltip>
