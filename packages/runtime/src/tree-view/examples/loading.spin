<script lang="ts">
import { icon } from "@spinjs/spinnaret/runtime";
import { button } from "@spinjs/spin/primitives";
import { animate, insetShadow, ui } from "@spinjs/spin";
import { tokens } from "@spinjs/theme/tokens";
import { treeView } from "@spinjs/spin/machines";

const tree = treeView({
  nodes: [
    { value: "packages", label: "packages" },
    { value: "packages/preset", label: "preset", children: [] },
    { value: "readme", label: "README.md", children: [] },
  ],
  expandedValue: [],
  loadChildren: "",
});
</script>
<!-- Lazy roots declare no children: expanding one calls the host's
  `loadChildren(value)` property (a function returning nodes) and shows
  the loading marker until LOAD_DONE. In this page the loader below is
  wired by the viewer; in your own code set the property yourself:

    tree.loadChildren = async (value) => fetchChildren(value);
-->
<div {...tree.Root({ base: ui({ marginInline: "auto", width: "full", maxWidth: tokens.spacing[64] }) })}>
  <span {...tree.Label({ base: ui({ marginBottom: tokens.spacing[2], display: "block", textStyle: "caption-emphasized" }) })}>Project Files</span>
  <div {...tree.Tree({ base: ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[0], borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[2] }) })}>
    <template for={tree.getVisibleRows()} as={row} key={row.node.value}>
      <div {...tree.Item(row, {
        base: ui({ position: "relative" }),
        selected: ui({ backgroundColor: tokens.color.surface_sunken }),
        notSelected: ui({ backgroundColor: "transparent" }),
      })}>
        <span {...tree.Rail(row, { base: ui({ pointerEvents: "none", position: "absolute", insetBlock: 0, width: 1, backgroundColor: tokens.color.border }) })}
          aria-hidden="true"></span>
        <button {...tree.BranchControl(row, {
          base: `${button({ tone: "bare" })} ${ui({ position: "relative", display: "flex", minHeight: 0, alignItems: "center", gap: tokens.spacing[1], borderRadius: tokens.radius.md, borderWidth: 0, borderStyle: "solid", borderColor: tokens.color.border, paddingInline: tokens.spacing[2], paddingBlock: tokens.spacing[1], textAlign: "left", transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.standard, states: { hover: { backgroundColor: tokens.color.surface } } })}`,
          focused: ui({ boxShadow: insetShadow(2, 0, 0, 0, tokens.color.primary) }),
        })}>
          <span {...tree.BranchIndicator(row, {
            base: ui({ height: tokens.spacing[4], width: tokens.spacing[4], flexShrink: 0, alignItems: "center", justifyContent: "center", color: tokens.color.text_muted, transitionProperty: ["transform"], transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.standard }),
            branch: ui({ display: "inline-flex" }),
            leaf: ui({ display: "none" }),
            expanded: ui({ rotate: 90 }),
          })}><span class={`${icon("chevron-right", { size: "sm" })} ${ui({ width: tokens.font.size.xs, height: tokens.font.size.xs, textStyle: "caption" })}`} aria-hidden="true"></span></span>
          <span {...tree.ItemIcon(row, { base: ui({ flexShrink: 0, color: tokens.color.primary }) })}
            show={tree.isBranch(row) && !tree.getItemState(row).expanded}
            aria-hidden="true"><span class={icon("folder", { size: "sm" })} aria-hidden="true"></span></span>
          <span {...tree.ItemIcon(row, { base: ui({ flexShrink: 0, color: tokens.color.primary }) })}
            show={tree.isBranch(row) && tree.getItemState(row).expanded}
            aria-hidden="true"><span class={icon("folder-open", { size: "sm" })} aria-hidden="true"></span></span>
          <span {...tree.ItemIcon(row, { base: ui({ flexShrink: 0, color: tokens.color.text_muted }) })}
            show={!tree.isBranch(row)}
            aria-hidden="true"><span class={icon("file", { size: "sm" })} aria-hidden="true"></span></span>
          <span {...tree.BranchText(row, { base: ui({ minWidth: 0, flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", textStyle: "label-regular" }) })}>{row.node.label}</span>
          <span {...tree.Loading(row, { base: ui({ marginInlineStart: "auto", flexShrink: 0, color: tokens.color.text_muted }) })}>
            <span class={`${icon("loader-circle", { size: "sm" })} ${ui({ animation: animate("spin", tokens.motion.duration.loop, tokens.motion.easing.linear) })}`} aria-hidden="true"></span>
          </span>
        </button>
      </div>
    </template>
  </div>
</div>
