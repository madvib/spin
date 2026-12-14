<script lang="ts">
import { icon } from "@spinjs/spinnaret/runtime";
import {button, label} from "@spinjs/runtime/primitives";
import { cx, rem, ui } from "@spinjs/runtime";
import { tokens } from "@spinjs/theme/tokens";
  import { combobox } from "@spinjs/runtime/combobox";

  const s = combobox({
    placeholder: "Search directory...",
    items: [
      { value: "ada", label: "Ada Lovelace — Analytical Engine" },
      { value: "grace", label: "Grace Hopper — Compiler Systems" },
      { value: "margaret", label: "Margaret Hamilton — Flight Software" },
      { value: "barbara", label: "Barbara Liskov — Distributed Systems" },
      { value: "radia", label: "Radia Perlman — Network Routing" },
    ],
  });
</script>

<div {...s.Root({ base: ui({ position: "relative", width: tokens.spacing[64], maxWidth: "full" }) })}>
  <label {...s.Label({
    base: `${label()} ${ui({ display: "block", transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate })}`,
    disabled: ui({ opacity: 0.5, cursor: "not-allowed" }),
    focused: ui({ color: tokens.color.primary }),
  })}>Assignee</label>

  <div {...s.Control({ base: ui({ position: "relative" }) })}>
    <input
      placeholder="Search directory..."
      {...s.Input({
        base: ui({ width: "full", transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate, states: { placeholder: { color: tokens.color.text_muted } } }),
        disabled: ui({ opacity: 0.6, cursor: "not-allowed" }),
        invalid: ui({ borderColor: tokens.color.border_strong }),
        open: ui({ borderColor: tokens.color.primary }),
      })}
    />

    <div class={ui({ position: "absolute", insetBlock: 0, right: 0, display: "flex", alignItems: "center", gap: tokens.spacing[1], paddingRight: tokens.spacing[1] })}>
      <button {...s.ClearTrigger({ base: cx(button({ tone: "ghost", size: "sm" }), ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1 })) })}
      ><span aria-hidden="true"><span class={`${icon("close", { size: "sm" })} ${ui({ display: "inline-block" })}`} aria-hidden="true"></span></span></button>
      <button {...s.Trigger({ base: cx(button({ tone: "ghost", size: "sm" }), ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1 })), disabled: ui({ cursor: "not-allowed" }) })}
      ><span {...s.TriggerIndicator({
        base: ui({ transitionProperty: ["transform", "translate", "scale", "rotate"], transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }),
        open: ui({ rotate: 180 }),
      })}><span class={`${icon("chevron-down", { size: "sm" })} ${ui({ display: "inline-block" })}`} aria-hidden="true"></span></span></button>
    </div>

    <div {...s.Positioner({
      base: ui({ position: "absolute", left: 0, top: "full", zIndex: tokens.z_index.dropdown, marginTop: tokens.spacing[1], width: "full", transformOrigin: "top", transitionProperty: "default", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }),
      closed: ui({ pointerEvents: "none", visibility: "invisible", scale: 0.95, opacity: 0 }),
    })}>
      <div {...s.Content({
        base: ui({ overflow: "hidden", borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, boxShadow: tokens.shadow.lg }),
        disabled: ui({ opacity: 0.6 }),
      })}>
        <div {...s.List({
          base: ui({ maxHeight: rem(15), overflowY: "auto", padding: tokens.spacing[1], transitionProperty: ["opacity"], transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }),
          empty: ui({ display: "none" }),
        })}>
          <template for={s.getBlocks()} as={block} key={block.id}>
            <div {...s.ItemGroup(block, { base: ui({ paddingBlock: tokens.spacing[1] }) })}>
              <span {...s.ItemGroupLabel(block, { base: ui({ display: "block", paddingInline: tokens.spacing[2], paddingBlock: tokens.spacing[1], textStyle: "caption-emphasized", color: tokens.color.text_muted }) })}>{block.label}</span>
              <template for={s.getRows(block)} as={row} key={row.value}>
                <div {...s.Item(row, {
                  base: ui({ position: "relative", display: "flex", cursor: "default", userSelect: "none", alignItems: "center", gap: tokens.spacing[2], borderRadius: tokens.radius.md, paddingInline: tokens.spacing[2], paddingBlock: tokens.spacing[1], textStyle: "body", transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }),
                  highlighted: ui({ backgroundColor: tokens.color.surface }),
                  selected: ui({ color: tokens.color.primary }),
                  disabled: ui({ cursor: "not-allowed", opacity: 0.5 }),
                })}>
                  <span {...s.ItemText(row, { base: ui({ minWidth: 0, flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }) })}>{row.label}</span>
                  <span {...s.ItemIndicator(row, {
                    base: ui({ display: "none", flexShrink: 0, color: tokens.color.primary, scale: 0.5, transitionProperty: "all", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }),
                    selected: ui({ display: "inline-block", scale: 1 }),
                  })}><span class={`${icon("check", { size: "sm" })} ${ui({ display: "inline-block" })}`} aria-hidden="true"></span></span>
                </div>
              </template>
            </div>
          </template>
        </div>
      </div>
    </div>
  </div>
</div>
