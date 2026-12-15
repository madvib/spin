<script lang="ts">
import { icon } from "studio-ui/icons";
import { tokens } from "studio-ui/tokens";
import { button, swatch } from "studio-ui/primitives";
import { cx, rem, ui } from "@spinjs/spinnaret/runtime";
import { combobox } from "@spinjs/runtime/combobox";

export const s = combobox({});
</script>

<div {...s.Root({ base: ui({ position: "relative", width: "full" }) })}>
  <div {...s.Control({ base: ui({ position: "relative" }) })}>
    <button
      data-testid="token-combobox-trigger"
      {...s.Trigger({ focusable: true }, {
        base: `${button({ tone: "bare" })} ${ui({ display: "flex", width: "full", cursor: "pointer", alignItems: "center", gap: tokens.spacing[2], borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "dashed", borderColor: tokens.color.border, backgroundColor: tokens.color.surface, paddingInline: tokens.spacing[2], paddingBlock: tokens.spacing[1], textAlign: "left", boxShadow: "none", states: { hover: { borderColor: tokens.color.primary } } })}`,
      })}
    >
      <span show={!s.inputValue} class={cx(icon("swatch-book", { size: "sm" }), `inline-block ${ui({ flexShrink: 0 })}`)} aria-hidden="true"></span>
      <span class={[`${ui({ minWidth: 0, flexGrow: 1, flexShrink: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" })} ${!s.inputValue ? ui({ color: tokens.color.text_muted }) : ""}`]}>{s.inputValue || "Search theme colors…"}</span>
      <span {...s.TriggerIndicator()}><span class={cx(icon("chevron-down", { size: "sm" }), "inline-block")} aria-hidden="true"></span></span>
    </button>
    <div {...s.Positioner({
      base: ui({ position: "absolute", left: 0, top: "full", zIndex: tokens.z_index.dropdown, marginTop: tokens.spacing[1], width: "max-content", minWidth: rem(16), maxWidth: rem(24), transformOrigin: "top", transitionProperty: "default", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }),
      closed: ui({ pointerEvents: "none", visibility: "hidden", scale: 0.95, opacity: 0 }),
    })}>
      <div {...s.Content({ base: ui({ overflow: "hidden", borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, boxShadow: tokens.shadow.lg }) })}>
        <div class={ui({ borderBottomWidth: tokens.border.width, borderBottomStyle: "solid", borderColor: tokens.color.border, padding: tokens.spacing[1] })}>
          <input
            data-testid="token-combobox-input"
            placeholder="Search the palette…"
            {...s.Input({ base: ui({ width: "full", states: { placeholder: { color: tokens.color.text_muted } } }) })}
          />
        </div>
        <div {...s.List({ base: ui({ maxHeight: rem(15), overflowY: "auto", padding: tokens.spacing[1] }) })}>
          <template for={s.getBlocks()} as={block} key={block.id}>
            <div {...s.ItemGroup(block, { base: ui({ paddingBlock: tokens.spacing[1] }) })}>
              <span {...s.ItemGroupLabel(block, { base: ui({ display: "block", paddingInline: tokens.spacing[2], paddingBlock: tokens.spacing[1], textStyle: "caption-emphasized", color: tokens.color.text_muted }) })}>{block.label}</span>
              <template for={s.getRows(block)} as={row} key={row.value}>
                <div {...s.Item(row, { base: ui({ position: "relative", display: "flex", cursor: "pointer", userSelect: "none", alignItems: "center", gap: tokens.spacing[3], borderRadius: tokens.radius.md, paddingInline: tokens.spacing[2], paddingBlock: tokens.spacing[1], textStyle: "body", states: { hover: { backgroundColor: tokens.color.surface_sunken } } }) })}>
                  <swatch show={!row.meta?.kind || row.meta?.kind === "color"} class={cx(swatch({ size: "sm" }), ui({ flexShrink: 0 }))} aria-hidden="true" style={'--swatch: ' + (row.meta?.swatch ?? 'transparent')}></swatch>
                  <span show={row.meta?.kind === "family"} class={ui({ flexShrink: 0, textStyle: "body" })} aria-hidden="true" style={'font-family: ' + (row.meta?.sample ?? 'inherit')}>Ag</span>
                  <span show={row.meta?.kind === "size"} class={ui({ flexShrink: 0 })} aria-hidden="true" style={'font-size: ' + (row.meta?.sample ?? 'inherit')}>Ag</span>
                  <span show={row.meta?.kind === "weight"} class={ui({ flexShrink: 0, textStyle: "body" })} aria-hidden="true" style={'font-weight: ' + (row.meta?.sample ?? 'inherit')}>Ag</span>
                  <span show={row.meta?.kind === "tracking"} class={ui({ flexShrink: 0, textStyle: "body" })} aria-hidden="true" style={'letter-spacing: ' + (row.meta?.sample ?? 'normal')}>Ag</span>
                  <span show={row.meta?.kind === "leading"} class={ui({ flexShrink: 0, textStyle: "body" })} aria-hidden="true" style={'line-height: ' + (row.meta?.sample ?? 'normal')}>Ag</span>
                  <span show={row.meta?.kind === "value"} class={ui({ flexShrink: 0, textStyle: "code", color: tokens.color.text_muted })} aria-hidden="true">{row.meta?.sample}</span>
                  <span {...s.ItemText(row, { base: ui({ minWidth: 0, flex: 1, wordBreak: "break-all" }) })}>{row.label}</span>
                  <span {...s.ItemIndicator(row, { base: ui({ flexShrink: 0, textStyle: "caption", color: tokens.color.primary }) })}><span class={cx(icon("check", { size: "sm" }), "inline-block")} aria-hidden="true"></span></span>
                </div>
              </template>
            </div>
          </template>
        </div>
      </div>
    </div>
  </div>
</div>
