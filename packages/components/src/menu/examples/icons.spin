<script lang="ts">
import { menu } from "../menu.presentation.ts";

const machine = menu({
  items: [
    { "value": "deploy", "label": "Deploy now" },
    { "value": "logs", "label": "View logs" },
    { "value": "rollback", "label": "Roll back" },
    { "value": "copy", "label": "Copy deploy URL" },
    { "value": "pause", "label": "Pause rollout" },
    { "value": "delete", "label": "Delete deploy" },
  ],
});
</script>
<div class="relative inline-block">
  <div class="relative" {...machine.getContextTriggerProps()}>
    <button
      class="secondary s-sm inline-flex items-center gap-2"
      {...machine.getTriggerProps()}>
      <span class="truncate">Deploy</span>
      <span aria-hidden="true"
        class="type-caption text-muted transition-transform duration-fast ease-decelerate"
        {...machine.getTriggerIndicatorProps()}><span class="inline-block i-lucide-chevron-down type-caption" aria-hidden="true"></span></span>
    </button>
  </div>
  <div {...machine.getPositionerProps()}>
    <div class="panel" {...machine.getContentProps()}>
      <template for={machine.getBlocks()} as={block} key={block.id}>
        <div class="py-1" {...machine.getItemGroupProps(block)}>
          <span show={block.label !== null} class="block px-2 pb-1 type-caption-emphasized text-muted"
            {...machine.getItemGroupLabelProps(block)}>{block.label}</span>
          <template for={machine.getRows(block)} as={row} key={row.value}>
            <div
              class="bare relative flex items-center gap-2 rounded-md px-2 py-1 type-body transition-colors duration-fast cursor-default"
              {...machine.getItemProps(row)}>
              <span class="shrink-0 type-caption text-muted"
                aria-hidden="true"><span class="inline-block i-lucide-rocket type-caption" aria-hidden="true" show={row.value === "deploy"}></span><span class="inline-block i-lucide-scroll-text type-caption" aria-hidden="true" show={row.value === "logs"}></span><span class="inline-block i-lucide-undo-2 type-caption" aria-hidden="true" show={row.value === "rollback"}></span><span class="inline-block i-lucide-copy type-caption" aria-hidden="true" show={row.value === "copy"}></span><span class="inline-block i-lucide-pause type-caption" aria-hidden="true" show={row.value === "pause"}></span><span class="inline-block i-lucide-trash-2 type-caption" aria-hidden="true" show={row.value === "delete"}></span></span>
              <span class="min-w-0 flex-1 truncate"
                {...machine.getItemTextProps(row)}>{row.label}</span>
              <span class="shrink-0 type-caption text-muted"
                {...machine.getItemShortcutProps(row)}>{row.shortcut}</span>
              <span aria-hidden="true"
                class="shrink-0 text-primary transition-transform duration-fast ease-decelerate scale-50 opacity-0"
                {...machine.getItemIndicatorProps(row)}><span class="inline-block i-lucide-check type-caption" aria-hidden="true"></span></span>
              <span aria-hidden="true"
                class="shrink-0 type-caption text-muted transition-transform duration-fast ease-decelerate"
                {...machine.getItemSubmenuIndicatorProps(row)}><span class="inline-block i-lucide-chevron-right type-caption" aria-hidden="true"></span></span>
              <div
                class="panel absolute start-full top-0 ms-2 min-w-40"
                show={machine.openSubmenu === row.value}
                {...machine.getSubmenuContentProps(row)}>
                <template for={machine.getSubmenuBlocks(row)} as={sub} key={sub.id}>
                  <div class="py-1" {...machine.getItemGroupProps(sub)}>
                    <span show={sub.label !== null} class="block px-2 pb-1 type-caption-emphasized text-muted"
                      {...machine.getItemGroupLabelProps(sub)}>{sub.label}</span>
                    <template for={machine.getRows(sub)} as={child} key={child.value}>
                      <div
                        class="bare relative flex items-center gap-2 rounded-md px-2 py-1 type-body transition-colors duration-fast cursor-default"
                        {...machine.getSubmenuItemProps(child)}>
                        <span class="min-w-0 flex-1 truncate"
                          {...machine.getItemTextProps(child)}>{child.label}</span>
                        <span class="shrink-0 type-caption text-muted"
                          {...machine.getItemShortcutProps(child)}>{child.shortcut}</span>
                        <span aria-hidden="true"
                          class="shrink-0 text-primary transition-transform duration-fast ease-decelerate scale-50 opacity-0"
                          {...machine.getItemIndicatorProps(child)}><span class="inline-block i-lucide-check type-caption" aria-hidden="true"></span></span>
                      </div>
                    </template>
                  </div>
                  <hr show={sub.separator}
                    {...machine.getSeparatorProps(sub)} />
                </template>
              </div>
            </div>
          </template>
        </div>
        <hr show={block.separator}
          {...machine.getSeparatorProps(block)} />
      </template>
    </div>
  </div>
</div>

<style>
[data-part="triggerIndicator"][data-state="open"] {
  @apply rotate-180;
}

[data-part="item"][data-disabled] {
  @apply opacity-50;
}

[data-part="itemIndicator"][data-checked] {
  @apply scale-100 opacity-100;
}

[data-part="itemSubmenuIndicator"][data-state="open"] {
  @apply rotate-90;
}

[data-part="submenu-item"][data-disabled] {
  @apply opacity-50;
}
</style>
