<script lang="ts">
import { treeView } from "../tree-view.presentation.ts";

const s = treeView({
  nodes:
    '[{"value": "packages", "label": "packages", "children": [{"value": "packages/components", "label": "components", "children": [{"value": "packages/combobox", "label": "combobox"}, {"value": "packages/select", "label": "select"}]}, {"value": "packages/theme", "label": "theme"}]}, {"value": "packages/preset", "label": "preset"}, {"value": "readme", "label": "README.md"}]',
  expandedValue: ["packages", "packages/components"],
});
</script>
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
        </button>
      </div>
    </template>
  </div>
</div>
