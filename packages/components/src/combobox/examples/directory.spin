<script lang="ts">
  import { combobox } from "../combobox.presentation.ts";

  const s = combobox({
    placeholder: "Search directory...",
    items: [
      { value: "ada", label: "Ada Lovelace — Analytical Engine" },
      { value: "grace", label: "Grace Hopper — Compiler Systems" },
      { value: "margaret", label: "Margaret Hamilton — Flight Software" },
      { value: "barbara", label: "Barbara Liskov — Distributed Systems" },
      { value: "radia", label: "Radia Perlman — Network Routing" },
    ],
  });
</script>

<div {...s.Root({ base: "relative w-64 max-w-full" })}>
  <label {...s.Label({
    base: "block transition-colors duration-fast ease-decelerate",
    disabled: "opacity-50 cursor-not-allowed",
    focused: "text-primary",
  })}>Assignee</label>

  <div {...s.Control({ base: "relative" })}>
    <input
      placeholder="Search directory..."
      {...s.Input({
        base: "w-full transition-colors duration-fast ease-decelerate placeholder:text-muted",
        disabled: "opacity-60 cursor-not-allowed",
        invalid: "border-strong",
        open: "border-primary",
      })}
    />

    <div class="absolute inset-y-0 right-0 flex items-center gap-1 pr-1">
      <button {...s.ClearTrigger({ base: "ghost icon s-sm" })}
      ><span aria-hidden="true"><span class="inline-block icon-sm i-lucide-x" aria-hidden="true"></span></span></button>
      <button {...s.Trigger({ base: "ghost icon s-sm", disabled: "cursor-not-allowed" })}
      ><span {...s.TriggerIndicator({
        base: "transition-transform duration-fast ease-decelerate",
        open: "rotate-180",
      })}><span class="inline-block icon-sm i-lucide-chevron-down" aria-hidden="true"></span></span></button>
    </div>

    <div {...s.Positioner({
      base: "absolute left-0 top-full z-dropdown mt-1 w-full origin-top transition duration-fast ease-decelerate",
      closed: "pointer-events-none invisible scale-95 opacity-0",
    })}>
      <div {...s.Content({
        base: "overflow-hidden rounded-lg border bg-surface-raised shadow-lg",
        disabled: "opacity-60",
      })}>
        <div {...s.List({
          base: "max-h-[15rem] overflow-y-auto p-1 transition-opacity duration-fast ease-decelerate",
          empty: "hidden",
        })}>
          <template for={s.getBlocks()} as={block} key={block.id}>
            <div {...s.ItemGroup(block, { base: "py-1" })}>
              <span {...s.ItemGroupLabel(block, { base: "block px-2 py-1 type-caption-emphasized text-muted" })}>{block.label}</span>
              <template for={s.getRows(block)} as={row} key={row.value}>
                <div {...s.Item(row, {
                  base: "relative flex cursor-default select-none items-center gap-2 rounded-md px-2 py-1 type-body transition-colors duration-fast ease-decelerate",
                  highlighted: "bg-surface",
                  selected: "text-primary",
                  disabled: "cursor-not-allowed opacity-50",
                })}>
                  <span {...s.ItemText(row, { base: "min-w-0 flex-1 truncate" })}>{row.label}</span>
                  <span {...s.ItemIndicator(row, {
                    base: "shrink-0 text-primary scale-50 opacity-0 transition-all duration-fast ease-decelerate",
                    selected: "scale-100 opacity-100",
                  })}><span class="inline-block icon-sm i-lucide-check" aria-hidden="true"></span></span>
                </div>
              </template>
            </div>
          </template>
        </div>
      </div>
    </div>
  </div>
</div>
