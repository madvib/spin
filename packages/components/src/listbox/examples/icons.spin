<script lang="ts">
import { listbox } from "../listbox.presentation.ts";

const machine = listbox({
  items: [
    { "value": "figma", "label": "Figma" },
    { "value": "photoshop", "label": "Photoshop" },
    { "value": "illustrator", "label": "Illustrator" },
    { "value": "sketch", "label": "Sketch" },
    { "value": "framer", "label": "Framer" },
    { "value": "vscode", "label": "VS Code" },
    { "value": "xd", "label": "Adobe XD" },
  ],
  multiple: true,
  value: ["figma","vscode"],
});
</script>

<div class="w-64 max-w-full" {...machine.getRootProps()}>
  <label
    class="block transition-colors duration-fast ease-decelerate"
    {...machine.getLabelProps()}
  >Design & Development Tools</label>

  <span
    class="block type-body text-muted transition-colors duration-fast ease-decelerate"
    {...machine.getValueTextProps()}
  >{machine.valueAsString}</span>

  <div
    class="panel max-h-60 overflow-y-auto"
    {...machine.getContentProps()}
  >
    <template for={machine.getBlocks()} as={block} key={block.id}>
      <div class="py-1" {...machine.getItemGroupProps(block)}>
        <span class="block px-2 py-1 type-caption-emphasized text-muted"
          {...machine.getItemGroupLabelProps(block)}>{block.label}</span>
        <template for={machine.getRows(block)} as={row} key={row.value}>
          <div
            class="relative flex cursor-default select-none items-center gap-2 rounded-md px-2 py-1 type-body transition-colors duration-fast ease-decelerate"
            {...machine.getItemProps(row)}
          >
            <span class="shrink-0 type-body text-muted" aria-hidden="true"><span show={row.value === "figma"} class="inline-block i-lucide-frame"></span><span show={row.value === "photoshop"} class="inline-block i-lucide-image"></span><span show={row.value === "illustrator"} class="inline-block i-lucide-pen-tool"></span><span show={row.value === "sketch"} class="inline-block i-lucide-square-dashed"></span><span show={row.value === "framer"} class="inline-block i-lucide-layers"></span><span show={row.value === "vscode"} class="inline-block i-lucide-code"></span><span show={row.value === "xd"} class="inline-block i-lucide-droplet"></span></span>
            <span class="min-w-0 flex-1 truncate"
              {...machine.getItemTextProps(row)}>{row.label}</span>
            <span
              aria-hidden="true"
              class="shrink-0 type-caption text-primary"
              {...machine.getItemIndicatorProps(row)}
            ><span class="i-lucide-check type-caption" aria-hidden="true"></span></span>
          </div>
        </template>
      </div>
    </template>
  </div>
</div>

<style>
[data-part="label"][data-disabled] {
  @apply opacity-50 cursor-not-allowed;
}

[data-part="value-text"][data-empty] {
  @apply hidden;
}

[data-part="item"][data-highlighted] {
  @apply bg-surface;
}

[data-part="item"][aria-selected="true"] {
  @apply bg-selected text-on-selected;
}

[data-part="item"][aria-disabled="true"] {
  @apply cursor-not-allowed opacity-50;
}
</style>
