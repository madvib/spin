<script lang="ts">
import { menu } from "../menu.presentation.ts";

const machine = menu({
  items: [
    { value: "profile", label: "Profile" },
    { value: "tokens", label: "API tokens" },
    { value: "billing", label: "Billing" },
    { separator: true },
    { value: "help", label: "Help & Support" },
    { separator: true },
    { value: "logout", label: "Log out" },
  ],
});
</script>
<div class="relative inline-block">
  <div class="relative" {...machine.getContextTriggerProps()}>
    <button
      class="secondary s-sm inline-flex items-center gap-3"
      {...machine.getTriggerProps()}>
      <span aria-hidden="true"
        class="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-primary type-caption-emphasized text-on-primary">PR</span>
      <span class="truncate">Priya Raman</span>
      <span aria-hidden="true"
        class="type-caption text-muted transition-transform duration-fast ease-decelerate"
        {...machine.getTriggerIndicatorProps()}><span class="inline-block i-lucide-chevron-down type-caption" aria-hidden="true"></span></span>
    </button>
  </div>
  <div {...machine.getPositionerProps()}>
    <div class="panel" {...machine.getContentProps()}>
      <div class="px-3 py-2 border-b">
        <div class="type-label">Priya Raman</div>
        <div class="type-caption text-muted">priya@lodestar.dev</div>
      </div>
      <template for={machine.getBlocks()} as={block} key={block.id}>
        <div class="py-1" {...machine.getItemGroupProps(block)}>
          <span show={block.label !== null} class="block px-2 pb-1 type-caption-emphasized text-muted"
            {...machine.getItemGroupLabelProps(block)}>{block.label}</span>
          <template for={machine.getRows(block)} as={row} key={row.value}>
            <div
              class="bare relative flex items-center gap-2 rounded-md px-2 py-1 type-body transition-colors duration-fast cursor-default"
              {...machine.getItemProps(row)}>
              <span class="shrink-0 type-caption text-muted"
                aria-hidden="true"><span class="inline-block i-lucide-circle-user-round type-caption" aria-hidden="true" show={row.value === "profile"}></span><span class="inline-block i-lucide-key-round type-caption" aria-hidden="true" show={row.value === "tokens"}></span><span class="inline-block i-lucide-credit-card type-caption" aria-hidden="true" show={row.value === "billing"}></span><span class="inline-block i-lucide-circle-question-mark type-caption" aria-hidden="true" show={row.value === "help"}></span><span class="inline-block i-lucide-log-out type-caption text-semantic-error" aria-hidden="true" show={row.value === "logout"}></span></span>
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

[data-part="item"][data-value="logout"] {
  @apply text-semantic-error;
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
