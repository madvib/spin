<script lang="ts">
import { icon } from "studio-ui/icons";
import { ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
import { button } from "studio-ui/primitives";
import { combobox } from "@spinjs/runtime/combobox";

export const s = combobox({
  placeholder: "Search Brand, Tokens, Components, Diagnostics…",
});
</script>

<div {...s.Root({ base: ui({ width: "full" }) })}>
  <div {...s.Control({ base: ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2], borderBottomWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, paddingInline: tokens.spacing[3], paddingBlock: tokens.spacing[2] }) })}>
    <span class={ui({ pointerEvents: "none", display: "flex", flexShrink: 0, alignItems: "center", color: tokens.color.text_muted })} aria-hidden="true">
      <span class={`${icon("search", { size: "sm" })} ${ui({ display: "inline-block" })}`}></span>
    </span>
    <input
      data-testid="command-palette-input"
      placeholder="Search Brand, Tokens, Components, Diagnostics…"
      {...s.Input({ base: `${button({ tone: "bare" })} ${ui({ width: "full", states: { placeholder: { color: tokens.color.text_muted } } })}` })}
    />
    <kbd class={ui({ flexShrink: 0 })}>esc</kbd>
  </div>
  <div {...s.Positioner()}>
    <div {...s.Content()}>
      <div {...s.List({ base: ui({ maxHeight: tokens.spacing[64], overflowY: "auto", padding: tokens.spacing[2] }) })}>
        <template for={s.getBlocks()} as={block} key={block.id}>
          <div {...s.ItemGroup(block, { base: ui({ paddingBlock: tokens.spacing[1] }) })}>
            <span {...s.ItemGroupLabel(block, { base: ui({ display: "block", paddingInline: tokens.spacing[2], paddingBlock: tokens.spacing[1], textStyle: "caption-emphasized", color: tokens.color.text_muted }) })}>{block.label}</span>
            <template for={s.getRows(block)} as={row} key={row.value}>
              <div
                data-command={row.value}
                {...s.Item(row, {
                  base: ui({ position: "relative", display: "flex", cursor: "pointer", userSelect: "none", alignItems: "center", gap: tokens.spacing[2], borderRadius: tokens.radius.md, paddingInline: tokens.spacing[2], paddingBlock: tokens.spacing[2], textStyle: "body", transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast }),
                  highlighted: ui({ backgroundColor: tokens.color.surface_sunken, color: tokens.color.primary }),
                })}
              >
                <span {...s.ItemText(row, { base: ui({ minWidth: 0, flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }) })}>{row.label}</span>
                <span {...s.ItemIndicator(row, { base: ui({ flexShrink: 0, textStyle: "caption", color: tokens.color.text_muted }) })}><span class={`${icon("corner-down-left", { size: "sm" })} ${ui({ display: "inline-block" })}`} aria-hidden="true"></span></span>
              </div>
            </template>
          </div>
        </template>
      </div>
      <div class={ui({ display: "flex", alignItems: "center", justifyContent: "between", borderTopWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface, paddingInline: tokens.spacing[3], paddingBlock: tokens.spacing[2], textStyle: "caption", color: tokens.color.text_muted })}>
        <span>↑↓ to navigate · ↵ to select · esc to close</span>
        <span>⌘K</span>
      </div>
    </div>
  </div>
</div>
