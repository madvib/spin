<script lang="ts">
import { themePicker } from "@spinjs/components/theme-picker";

const s = themePicker({ syncDocument: false });
</script>

<div {...s.Root({ base: "relative inline-flex shrink-0 items-center" })}>
  <button
    data-testid="theme-picker"
    {...s.Trigger({ base: "bare inline-flex h-8 shrink-0 items-center gap-2 border-0 px-3 text-muted transition-colors hover:bg-surface-sunken" })}
  >
    <span data-swatch-theme={s.value} {...s.TriggerSwatch({ base: "inline-flex h-4 items-center" })}>
      <span class="h-4 w-4 rounded-sm border bg-primary"></span>
    </span>
    <span {...s.TriggerLabel({ base: "max-w-36 truncate type-caption" })}>{s.value}</span>
    <span {...s.TriggerIndicator({ base: "inline-flex shrink-0 items-center text-muted" })}><span class="inline-block icon-sm i-lucide-chevron-down" aria-hidden="true"></span></span>
  </button>
  <div {...s.Positioner({ base: "absolute z-dropdown" })}>
    <div
      data-testid="theme-list"
      {...s.Content({ base: "min-w-40 rounded-lg border bg-surface-raised p-1 shadow-lg" })}
    >
      <div {...s.List()}>
        <template for={s.getItems()} as={row} key={row.value}>
          <div
            role="option"
            data-theme-option={row.value}
            {...s.Item(row, {
              base: "bare flex w-full cursor-default items-center gap-2 rounded-md px-2 py-1 type-body transition-colors hover:bg-surface-sunken",
              selected: "bg-surface-sunken text-primary",
            })}
          >
            <span data-swatch-theme={row.value} {...s.ItemSwatch(row, { base: "inline-flex h-4 items-center gap-1" })}>
              <span class="h-2 w-2 shrink-0 rounded-full border bg-surface"></span>
              <span class="h-2 w-2 shrink-0 rounded-full bg-primary"></span>
              <span class="h-2 w-2 shrink-0 rounded-full bg-secondary"></span>
            </span>
            <span {...s.ItemLabel(row, { base: "flex-1 truncate" })}>{row.label}</span>
            <span class="inline-block i-lucide-sun h-3 w-3 shrink-0 text-muted" show={s.getItemState(row).dualMode}></span>
            <span show={s.getItemState(row).selected} {...s.ItemIndicator(row, { base: "inline-block i-lucide-check h-4 w-4 shrink-0 text-primary" })}></span>
          </div>
        </template>
      </div>
    </div>
  </div>
</div>
