<script lang="ts">
import { icon } from "@spinjs/spinnaret/runtime";
import { ui } from "@spinjs/spin";
import { tokens } from "@spinjs/theme/tokens";
import { accordion } from "@spinjs/spin/machines";

const a = accordion();
const item = ui({
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  borderRadius: tokens.radius.surface,
  backgroundColor: tokens.color.surface_raised,
  overflow: "hidden",
});
const trigger = ui({
  display: "flex",
  width: "full",
  alignItems: "center",
  justifyContent: "between",
  gap: tokens.spacing[3],
  paddingBlock: tokens.spacing[3],
  paddingInline: tokens.spacing[4],
  textStyle: "label",
  color: tokens.color.text,
  cursor: "pointer",
  textAlign: "start",
  states: {
    hover: { backgroundColor: tokens.color.surface_sunken },
    disabled: { color: tokens.color.text_muted, cursor: "not-allowed" },
  },
});
const panel = ui({
  display: "grid",
  transitionProperty: ["grid-template-rows", "visibility"],
  transitionDuration: tokens.motion.duration.slow,
  transitionTimingFunction: tokens.motion.easing.standard,
});
const inner = ui({
  overflow: "hidden",
  minHeight: 0,
  paddingInline: tokens.spacing[4],
  paddingBlockEnd: tokens.spacing[4],
  textStyle: "body-sm",
  color: tokens.color.text_muted,
});
const chevron = ui({
  display: "inline-flex",
  flexShrink: 0,
  transitionProperty: "transform",
  transitionDuration: tokens.motion.duration.fast,
  transitionTimingFunction: tokens.motion.easing.standard,
});
</script>

<div {...a.Root({ base: ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2], width: "full" }) })} multiple data-default-value="canvas" data-disabled-values="returns">
  <div {...a.Item("canvas", { base: item })}>
    <button {...a.Trigger("canvas", { base: trigger })}>
      <span>Canvas tote</span>
      <span {...a.Chevron("canvas", { base: chevron })}><i class={icon("chevron-down")} aria-hidden="true"></i></span>
    </button>
    <div {...a.Panel("canvas", { base: panel })}>
      <div class={inner}>Heavyweight cotton canvas with reinforced handles. Fits a 14-inch laptop and a paperback.</div>
    </div>
  </div>
  <div {...a.Item("shipping", { base: item })}>
    <button {...a.Trigger("shipping", { base: trigger })}>
      <span>Shipping details</span>
      <span {...a.Chevron("shipping", { base: chevron })}><i class={icon("chevron-down")} aria-hidden="true"></i></span>
    </button>
    <div {...a.Panel("shipping", { base: panel })}>
      <div class={inner}>Orders ship within two business days. Free carbon-neutral delivery over $75.</div>
    </div>
  </div>
  <div {...a.Item("returns", { base: item })}>
    <button {...a.Trigger("returns", { base: trigger })}>
      <span>Returns</span>
      <span {...a.Chevron("returns", { base: chevron })}><i class={icon("chevron-down")} aria-hidden="true"></i></span>
    </button>
    <div {...a.Panel("returns", { base: panel })}>
      <div class={inner}>Thirty days to return, postage prepaid. Exchanges ship the same day.</div>
    </div>
  </div>
</div>
