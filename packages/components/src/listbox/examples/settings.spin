<script lang="ts">
import { listbox } from "../listbox.presentation.ts";

const s = listbox({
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

<div {...s.Root({ base: "w-64 max-w-full" })}>
  <label
    {...s.Label({
      base: "block transition-colors duration-fast ease-decelerate",
      disabled: "opacity-50 cursor-not-allowed",
    })}>Settings Preferences</label>

  <span
    {...s.ValueText({
      base: "block type-body text-muted transition-colors duration-fast ease-decelerate",
      empty: "hidden",
    })}
  >{s.valueAsString}</span>

  <div
    {...s.Content({ base: "panel max-h-60 overflow-y-auto" })}
  >
    <template for={s.getBlocks()} as={block} key={block.id}>
      <div {...s.ItemGroup(block, { base: "py-1" })}>
        <span
          {...s.ItemGroupLabel(block, {
            base: "block px-2 py-1 type-caption-emphasized text-muted",
          })}>{block.label}</span>
        <template for={s.getRows(block)} as={row} key={row.value}>
          <div
            {...s.Item(row, {
              base: "relative flex cursor-default select-none items-center gap-2 rounded-md px-2 py-1 type-body transition-colors duration-fast ease-decelerate",
              highlighted: "bg-surface",
              selected: "bg-selected text-on-selected",
              disabled: "cursor-not-allowed opacity-50",
            })}
          >
            <span
              {...s.ItemText(row, { base: "min-w-0 flex-1 truncate" })}>{row.label}</span>
            <span
              aria-hidden="true"
              {...s.ItemIndicator(row, { base: "shrink-0 type-caption text-primary" })}
            ><span class="i-lucide-check type-caption" aria-hidden="true"></span></span>
          </div>
        </template>
      </div>
    </template>
  </div>
</div>
