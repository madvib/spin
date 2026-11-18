<script lang="ts">
import { cascade } from "../cascade.presentation.ts";

const s = cascade({
  collection:
    '[{"value":"asia","label":"Asia","children":[{"value":"india","label":"India"},{"value":"japan","label":"Japan"}]},{"value":"europe","label":"Europe","children":[{"value":"france","label":"France"},{"value":"germany","label":"Germany"}]}]',
});
</script>
<div {...s.Root({ base: "relative w-64 max-w-full" })}>
  <label
    {...s.Label({
      base: "block transition-opacity duration-fast ease-decelerate",
      disabled: "opacity-50",
    })}>Region</label>

  <div {...s.Control({ base: "flex items-center gap-1" })}>
    <button
      {...s.Trigger({
        base: "bare flex h-8 min-w-0 flex-1 items-center gap-2 rounded-md border bg-field px-3 type-label transition-colors duration-fast ease-decelerate hover:border-strong",
        open: "border-strong bg-surface-raised",
        focused: "ring-2 ring-border-strong",
        disabled: "opacity-50 cursor-not-allowed",
      })}
    >
      <span {...s.ValueText({ base: "min-w-0 flex-1 truncate text-left" })}>
        <span class="text-muted" hidden={s.value.length > 0}>Select region…</span>
        <template for={s.getValueTextRows()} as={row} key={row.value}>
          <span>{row.value}</span>
        </template>
      </span>
      <span
        aria-hidden="true"
        {...s.Indicator({
          base: "shrink-0 text-muted transition-transform duration-fast ease-decelerate",
          open: "rotate-180",
        })}
      ><span class="i-lucide-chevron-down icon-sm" aria-hidden="true"></span></span>
    </button>
    <button
      aria-hidden="true"
      tabindex="-1"
      hidden={s.value.length === 0}
      {...s.ClearTrigger({
        base: "ghost icon s-sm flex h-6 w-6 shrink-0 items-center justify-center text-muted hover:bg-surface",
      })}
    ><span class="i-lucide-x icon-sm" aria-hidden="true"></span></button>
  </div>

  <div
    {...s.Positioner({
      base: "absolute z-dropdown inset-x-0 top-full mt-1 origin-top-left transition duration-fast ease-decelerate",
      closed: "pointer-events-none invisible scale-95 opacity-0",
    })}
  >
    <div
      {...s.Content({ base: "panel flex w-max max-w-[calc(100vw-2rem)] gap-1 overflow-x-auto" })}
    >
      <template for={s.getLevels()} as={level} key={level.key}>
        <div
          {...s.List(level, {
            base: "panel-list max-h-56 w-40 overflow-y-auto overscroll-contain",
          })}
        >
          <template for={s.getItems(level)} as={row} key={row.key}>
            <div
              {...s.Item(row, {
                base: "bare flex cursor-default items-center gap-2 rounded-md px-2 py-1 type-body transition-colors duration-fast ease-decelerate",
              })}
            >
              <span {...s.ItemText(row, { base: "min-w-0 flex-1 truncate" })}>{row.label}</span>
              <span
                aria-hidden="true"
                class="shrink-0 text-muted"
                hidden={!row.hasChildren}
              ><span class="i-lucide-chevron-right type-caption" aria-hidden="true"></span></span>
              <span
                aria-hidden="true"
                {...s.ItemIndicator(row, { base: "shrink-0 text-primary" })}
              ><span class="i-lucide-check type-caption" aria-hidden="true"></span></span>
            </div>
          </template>
        </div>
      </template>
    </div>

  </div>

  <input {...s.HiddenInput()} />
</div>
