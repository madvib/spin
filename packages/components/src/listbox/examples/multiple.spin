<script lang="ts">
import { listbox } from "../listbox.presentation.ts";

const s = listbox({
  items: [
    { "value": "typescript", "label": "TypeScript" },
    { "value": "javascript", "label": "JavaScript" },
    { "value": "python", "label": "Python" },
    { "value": "go", "label": "Go" },
    { "value": "rust", "label": "Rust" },
    { "value": "java", "label": "Java" },
    { "value": "cpp", "label": "C++" },
    { "value": "swift", "label": "Swift" },
  ],
  multiple: true,
  value: ["typescript","javascript"],
});
</script>

<div {...s.Root({ base: "w-64 max-w-full" })}>
  <label
    {...s.Label({
      base: "block transition-colors duration-fast ease-decelerate",
      disabled: "opacity-50 cursor-not-allowed",
    })}>Languages</label>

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
