<script lang="ts">
import { icon } from "studio-ui/icons";
import { cx, em, rem, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "studio-ui/tokens";
import { button } from "studio-ui/primitives";
import { combobox } from "@spinjs/spin/machines";

export const combo = combobox({});
</script>

<div {...combo.Root({ base: ui({ position: "relative", width: "full", minWidth: 0 }) })}>
  <div {...combo.Control({ base: ui({ position: "relative", minWidth: 0 }) })}>
    <input
      data-testid="font-combobox-input"
      style={'font-family: "' + combo.inputValue + '", ui-sans-serif, system-ui, sans-serif'}
      {...combo.Input({ base: ui({ width: "full", minWidth: 0, states: { placeholder: { color: tokens.color.text_muted } } }) })}
    />
    <div class={ui({ position: "absolute", insetBlock: 0, right: 0, display: "flex", alignItems: "center", gap: tokens.spacing[1], paddingRight: tokens.spacing[1] })}>
      <button {...combo.ClearTrigger({ base: button({ tone: "ghost", size: "sm" }) })}><span aria-hidden="true"><span class={cx(icon("close", { size: "sm" }), ui({ display: "inline-block", verticalAlign: em(-0.125), fontSize: tokens.icon.sm }))} aria-hidden="true"></span></span></button>
      <button {...combo.Trigger({ base: button({ tone: "ghost", size: "sm" }) })}><span {...combo.TriggerIndicator()}><span class={cx(icon("chevron-down", { size: "sm" }), ui({ display: "inline-block", verticalAlign: em(-0.125), fontSize: tokens.icon.sm }))} aria-hidden="true"></span></span></button>
    </div>
    <div {...combo.Positioner({
      base: ui({ position: "absolute", left: 0, top: "full", zIndex: tokens.z_index.dropdown, marginTop: tokens.spacing[1], width: "full", transformOrigin: "top", transitionProperty: "default", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }),
      closed: ui({ pointerEvents: "none", visibility: "invisible", scale: 0.95, opacity: 0 }),
    })}>
      <div {...combo.Content({ base: ui({ overflow: "hidden", borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, boxShadow: tokens.shadow.lg }) })}>
        <div {...combo.List({ base: ui({ maxHeight: rem(15), overflowY: "auto", padding: tokens.spacing[1] }) })}>
          <template for={combo.getBlocks()} as={block} key={block.id}>
            <div {...combo.ItemGroup(block, { base: ui({ paddingBlock: tokens.spacing[1] }) })}>
              <span {...combo.ItemGroupLabel(block, { base: ui({ display: "block", paddingInline: tokens.spacing[2], paddingBlock: tokens.spacing[1], textStyle: "caption-emphasized", color: tokens.color.text_muted }) })}>{block.label}</span>
              <template for={combo.getRows(block)} as={row} key={row.value}>
                <div {...combo.Item(row, { base: ui({ position: "relative", display: "flex", cursor: "default", userSelect: "none", alignItems: "center", gap: tokens.spacing[2], borderRadius: tokens.radius.md, paddingInline: tokens.spacing[2], paddingBlock: tokens.spacing[1], textStyle: "body" }) })}>
                  <span style={'font-family: "' + row.label + '", ui-sans-serif, system-ui, sans-serif'} {...combo.ItemText(row, { base: ui({ minWidth: 0, flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }) })}>{row.label}</span>
                  <span {...combo.ItemIndicator(row, { base: ui({ flexShrink: 0, textStyle: "caption", color: tokens.color.primary }) })}><span class={cx(icon("check", { size: "sm" }), ui({ display: "inline-block", verticalAlign: em(-0.125), fontSize: tokens.icon.sm }))} aria-hidden="true"></span></span>
                </div>
              </template>
            </div>
          </template>
        </div>
      </div>
    </div>
  </div>
</div>
