<script lang="ts">
import { listbox } from "../listbox.presentation.ts";

const machine = listbox({
  items: [
    { "value": "dark-theme", "label": "Dark Theme", "group": "Appearance" },
    { "value": "system-theme", "label": "System Theme", "group": "Appearance" },
    { "value": "light-theme", "label": "Light Theme", "group": "Appearance" },
    {
      "value": "notifications",
      "label": "Push Notifications",
      "group": "Privacy",
    },
    { "value": "privacy-mode", "label": "Privacy Mode", "group": "Privacy" },
    {
      "value": "public-profile",
      "label": "Public Profile",
      "group": "Account",
    },
    { "value": "two-factor", "label": "Two-Factor Auth", "group": "Security" },
    { "value": "mobile-sync", "label": "Mobile Sync", "group": "Sync" },
  ],
  multiple: true,
  value: ["dark-theme","notifications","two-factor"],
});
</script>

<div class="w-64 max-w-full" {...machine.getRootProps()}>
  <label
    class="block transition-colors duration-fast ease-decelerate"
    {...machine.getLabelProps()}
  >Settings Preferences</label>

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
