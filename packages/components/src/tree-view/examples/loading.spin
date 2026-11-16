<script lang="ts">
import { treeView } from "../tree-view.presentation.ts";

const machine = treeView({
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
<div class="mx-auto w-full max-w-sm" {...machine.getRootProps()}>
  <span class="mb-4 block type-caption-emphasized"
    {...machine.getLabelProps()}>Project Files</span>
  <div
    class="flex flex-col gap-1 rounded-lg border bg-surface-raised p-3"
    {...machine.getTreeProps()}>
    <template for={machine.getVisibleRows()} as={row} key={row.node.value}>
      <div class="relative" {...machine.getItemProps(row)}>
        <span class="pointer-events-none absolute inset-y-0 w-[1px] bg-border"
          aria-hidden="true" {...machine.getRailProps(row)}></span>
        <button
          class="bare relative flex min-h-0 items-center gap-2 rounded-lg border-0 px-3 py-2 text-left transition-colors duration-fast ease-standard hover:bg-surface"
          {...machine.getBranchControlProps(row)}
        >
          <span
            class="h-4 w-4 shrink-0 items-center justify-center text-muted transition-transform duration-fast ease-standard"
            {...machine.getBranchIndicatorProps(row)}>
            <span class="i-lucide-chevron-right type-caption"
              aria-hidden="true"></span>
          </span>
          <span
            show={machine.isBranch(row) && !machine.getItemState(row).expanded}
            class="i-lucide-folder shrink-0 text-primary"
            aria-hidden="true" {...machine.getItemIconProps(row)}></span>
          <span
            show={machine.isBranch(row) && machine.getItemState(row).expanded}
            class="i-lucide-folder-open shrink-0 text-primary"
            aria-hidden="true" {...machine.getItemIconProps(row)}></span>
          <span show={!machine.isBranch(row)}
            class="i-lucide-file shrink-0 text-muted" aria-hidden="true"
            {...machine.getItemIconProps(row)}></span>
          <span class="min-w-0 flex-1 truncate type-body"
            {...machine.getBranchTextProps(row)}>{row.node.label}</span>
          <span class="ms-auto shrink-0 text-muted"
            {...machine.getLoadingProps(row)}><span class="i-lucide-loader-circle animate-spin" aria-hidden="true"></span></span>
        </button>
      </div>
    </template>
  </div>
</div>

<style>
[data-part="item"][data-selected] {
  @apply bg-surface-sunken;
}

[data-part="item"]:not([data-selected]) {
  @apply bg-transparent;
}

[data-part="branchIndicator"][data-branch] {
  @apply inline-flex;
}

[data-part="branchIndicator"]:not([data-branch]) {
  @apply hidden;
}

[data-part="branchIndicator"][data-state="open"] {
  @apply rotate-90;
}
</style>
