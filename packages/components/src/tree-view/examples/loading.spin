<script lang="ts">
import { treeView } from "../tree-view.presentation.ts";

const s = treeView({
  nodes:
    '[{"value": "packages", "label": "packages"}, {"value": "packages/preset", "label": "preset", "children": []}, {"value": "readme", "label": "README.md", "children": []}]',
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
<div {...s.Root({ base: "mx-auto w-full max-w-sm" })}>
  <span {...s.Label({ base: "mb-4 block type-caption-emphasized" })}>Project Files</span>
  <div {...s.Tree({ base: "flex flex-col gap-1 rounded-lg border bg-surface-raised p-3" })}>
    <template for={s.getVisibleRows()} as={row} key={row.node.value}>
      <div {...s.Item(row, {
        base: "relative",
        selected: "bg-surface-sunken",
        notSelected: "bg-transparent",
      })}>
        <span {...s.Rail(row, { base: "pointer-events-none absolute inset-y-0 w-[1px] bg-border" })}
          aria-hidden="true"></span>
        <button {...s.BranchControl(row, {
          base: "bare relative flex min-h-0 items-center gap-2 rounded-lg border-0 px-3 py-2 text-left transition-colors duration-fast ease-standard hover:bg-surface",
        })}>
          <span {...s.BranchIndicator(row, {
            base: "h-4 w-4 shrink-0 items-center justify-center text-muted transition-transform duration-fast ease-standard",
            branch: "inline-flex",
            leaf: "hidden",
            expanded: "rotate-90",
          })}><span class="i-lucide-chevron-right type-caption" aria-hidden="true"></span></span>
          <span {...s.ItemIcon(row, { base: "shrink-0 text-primary" })}
            show={s.isBranch(row) && !s.getItemState(row).expanded}
            aria-hidden="true"><span class="i-lucide-folder" aria-hidden="true"></span></span>
          <span {...s.ItemIcon(row, { base: "shrink-0 text-primary" })}
            show={s.isBranch(row) && s.getItemState(row).expanded}
            aria-hidden="true"><span class="i-lucide-folder-open" aria-hidden="true"></span></span>
          <span {...s.ItemIcon(row, { base: "shrink-0 text-muted" })}
            show={!s.isBranch(row)}
            aria-hidden="true"><span class="i-lucide-file" aria-hidden="true"></span></span>
          <span {...s.BranchText(row, { base: "min-w-0 flex-1 truncate type-body" })}>{row.node.label}</span>
          <span {...s.Loading(row, { base: "ms-auto shrink-0 text-muted" })}>
            <span class="i-lucide-loader-circle animate-spin" aria-hidden="true"></span>
          </span>
        </button>
      </div>
    </template>
  </div>
</div>
