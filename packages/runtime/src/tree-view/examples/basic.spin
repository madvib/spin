<script lang="ts">
import { icon } from "@spinjs/spinnaret/runtime";
import { button } from "@spinjs/runtime/primitives";
import { insetShadow, ui } from "@spinjs/runtime";
import { tokens } from "@spinjs/theme/tokens";
import { treeView } from "@spinjs/runtime/tree-view";

const s = treeView({
  nodes: [
    {
      value: "packages",
      label: "packages",
      children: [
        {
          value: "packages/components",
          label: "components",
          children: [
            { value: "packages/combobox", label: "combobox" },
            { value: "packages/select", label: "select" },
          ],
        },
        { value: "packages/theme", label: "theme" },
      ],
    },
    { value: "packages/preset", label: "preset" },
    { value: "readme", label: "README.md" },
  ],
  expandedValue: ["packages", "packages/components"],
});
</script>
<div {...s.Root({ base: ui({ marginInline: "auto", width: "full", maxWidth: tokens.spacing[64] }) })}>
  <span {...s.Label({ base: ui({ marginBottom: tokens.spacing[2], display: "block", textStyle: "caption-emphasized" }) })}>Project Files</span>
  <div {...s.Tree({ base: ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[0], borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[2] }) })}>
    <template for={s.getVisibleRows()} as={row} key={row.node.value}>
      <div {...s.Item(row, {
        base: ui({ position: "relative" }),
        selected: ui({ backgroundColor: tokens.color.surface_sunken }),
        notSelected: ui({ backgroundColor: "transparent" }),
      })}>
        <span {...s.Rail(row, { base: ui({ pointerEvents: "none", position: "absolute", insetBlock: 0, width: 1, backgroundColor: tokens.color.border }) })}
          aria-hidden="true"></span>
        <button {...s.BranchControl(row, {
          base: `${button({ tone: "bare" })} ${ui({ position: "relative", display: "flex", minHeight: 0, alignItems: "center", gap: tokens.spacing[1], borderRadius: tokens.radius.md, borderWidth: 0, borderStyle: "solid", borderColor: tokens.color.border, paddingInline: tokens.spacing[2], paddingBlock: tokens.spacing[1], textAlign: "left", transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.standard, states: { hover: { backgroundColor: tokens.color.surface } } })}`,
          focused: ui({ boxShadow: insetShadow(2, 0, 0, 0, tokens.color.primary) }),
        })}>
          <span {...s.BranchIndicator(row, {
            base: ui({ height: tokens.spacing[4], width: tokens.spacing[4], flexShrink: 0, alignItems: "center", justifyContent: "center", color: tokens.color.text_muted, transitionProperty: ["transform"], transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.standard }),
            branch: ui({ display: "inline-flex" }),
            leaf: ui({ display: "none" }),
            expanded: ui({ rotate: 90 }),
          })}><span class={`${icon("chevron-right", { size: "sm" })} ${ui({ width: tokens.font.size.xs, height: tokens.font.size.xs, textStyle: "caption" })}`} aria-hidden="true"></span></span>
          <span {...s.ItemIcon(row, { base: ui({ flexShrink: 0, color: tokens.color.primary }) })}
            show={s.isBranch(row) && !s.getItemState(row).expanded}
            aria-hidden="true"><span class={icon("folder", { size: "sm" })} aria-hidden="true"></span></span>
          <span {...s.ItemIcon(row, { base: ui({ flexShrink: 0, color: tokens.color.primary }) })}
            show={s.isBranch(row) && s.getItemState(row).expanded}
            aria-hidden="true"><span class={icon("folder-open", { size: "sm" })} aria-hidden="true"></span></span>
          <span {...s.ItemIcon(row, { base: ui({ flexShrink: 0, color: tokens.color.text_muted }) })}
            show={!s.isBranch(row)}
            aria-hidden="true"><span class={icon("file", { size: "sm" })} aria-hidden="true"></span></span>
          <span {...s.BranchText(row, { base: ui({ minWidth: 0, flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", textStyle: "label-regular" }) })}>{row.node.label}</span>
        </button>
      </div>
    </template>
  </div>
</div>
