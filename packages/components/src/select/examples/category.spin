<script lang="ts">
import { select } from "../select.presentation.ts";

const s = select({
  items: [
    { "value": "react", "label": "React" },
    { "value": "vue", "label": "Vue" },
    { "value": "angular", "label": "Angular" },
    { "value": "svelte", "label": "Svelte" },
    { "value": "ui-design", "label": "UI Design" },
    { "value": "ux-design", "label": "UX Design" },
    { "value": "graphic-design", "label": "Graphic Design" },
    { "value": "product-management", "label": "Product Management" },
    { "value": "marketing", "label": "Marketing" },
    { "value": "sales", "label": "Sales" },
  ],
});
</script>
<div {...s.Root({ base: "relative w-64 max-w-full" })}>
  <label {...s.Label({
    base: "block transition-opacity duration-fast ease-decelerate",
    disabled: "opacity-50",
  })}>Category</label>

  <div {...s.Control({ base: "flex items-center gap-1" })}>
    <button {...s.Trigger({
      base: "bare flex h-8 min-w-0 flex-1 items-center gap-2 rounded-md border bg-surface px-3 type-label transition-colors duration-fast ease-decelerate hover:bg-surface-raised",
      open: "bg-surface-raised border-strong",
      focused: "ring-2 ring-border-strong",
      disabled: "opacity-50 cursor-not-allowed",
    })}>
      <span {...s.ValueText({ base: "min-w-0 flex-1 truncate text-left" })}>
        <template for={s.getSelectedRows()} as={row} key={row.value}>
          <span>{row.label}</span>
        </template>
      </span>
      <span {...s.TriggerIndicator({
        base: "shrink-0 text-muted transition-transform duration-fast ease-decelerate",
        open: "rotate-180",
      })}><span class="i-lucide-chevron-down type-caption" aria-hidden="true"></span></span>
    </button>
    <button
      aria-hidden="true"
      tabindex="-1"
      {...s.ClearTrigger({
        base: "flex h-6 w-6 shrink-0 items-center justify-center ghost icon s-sm text-muted transition-colors duration-fast ease-decelerate hover:bg-surface",
      })}
    ><span class="i-lucide-x type-caption" aria-hidden="true"></span></button>
  </div>

  <div {...s.Positioner({
    base: "absolute z-dropdown left-0 top-full mt-1 w-full origin-top-left transition duration-fast ease-decelerate min-w-[12rem]",
    closed: "pointer-events-none invisible scale-95 opacity-0",
  })}>
    <div {...s.Content({ base: "max-h-56 overflow-y-auto overscroll-contain rounded-lg border bg-surface-raised p-1 shadow-lg" })}>
      <div role="group" {...s.List({ base: "flex flex-col p-1" })}>
        <template for={s.getRows()} as={row} key={row.value}>
          <div {...s.Item(row, {
            base: "flex cursor-default items-center gap-2 rounded-md px-2 py-1 type-body transition-colors duration-fast ease-decelerate",
            highlighted: "bg-surface",
            disabled: "opacity-50 pointer-events-none",
          })}>
            <span {...s.ItemText(row, { base: "min-w-0 flex-1 truncate" })}>{row.label}</span>
            <span {...s.ItemIndicator(row, {
              base: "shrink-0 text-primary opacity-0 transition-opacity duration-fast ease-decelerate",
              selected: "opacity-100",
            })}><span class="i-lucide-check type-caption" aria-hidden="true"></span></span>
          </div>
        </template>
      </div>
    </div>
  </div>

  <select {...s.HiddenSelect({ base: "sr-only" })} aria-hidden="true"></select>
</div>
